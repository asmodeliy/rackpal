// Bluetooth LE transport. The host advertises and runs the GATT server, the other phone scans and connects.
import { Capacitor } from '@capacitor/core';
import { BluetoothLowEnergy as ble } from '@capgo/capacitor-bluetooth-low-energy';
import { ForegroundService } from '@capawesome-team/capacitor-android-foreground-service';
import { LocalNotifications } from '@capacitor/local-notifications';

const SERVICE = '7a1e0001-5b0c-4f6a-9d2e-1c4b8f3a6d10';
const TO_HOST = '7a1e0002-5b0c-4f6a-9d2e-1c4b8f3a6d10';
const TO_JOIN = '7a1e0003-5b0c-4f6a-9d2e-1c4b8f3a6d10';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fail = (code) => Object.assign(new Error(code), { code });
const within = (p, ms) =>
  Promise.race([
    p,
    sleep(ms).then(() => {
      throw fail('failed');
    }),
  ]);
const android = () => Capacitor.getPlatform() === 'android';

export const available = Capacitor.isNativePlatform();

export function createBle(notice) {
  let role = null;
  let device = null;
  let size = 20;
  async function ready(mode) {
    if (!available) throw fail('failed');
    await ble.removeAllListeners();
    await ble.initialize({ mode });
    const p = await ble.requestPermissions();
    if (p.bluetooth !== 'granted' && p.location !== 'granted') throw fail('denied');
    if (!(await ble.isEnabled()).enabled) throw fail('off');
    await LocalNotifications.requestPermissions().catch(() => {});
    // Keeps the link alive with the screen off. iOS uses the background modes in Info.plist instead.
    if (android())
      await ForegroundService.startForegroundService({
        id: 1,
        title: notice(),
        body: 'Rackpal',
        smallIcon: 'ic_stat_link',
        silent: true,
      }).catch(() => {});
  }
  async function stop() {
    const was = role;
    const id = device;
    role = null;
    device = null;
    size = 20;
    if (!was) return;
    await ble.removeAllListeners().catch(() => {});
    if (was === 'join') {
      await ble.stopScan().catch(() => {});
      if (id) await ble.disconnect({ deviceId: id }).catch(() => {});
    } else {
      await ble.stopAdvertising().catch(() => {});
      await ble.removeGattService({ service: SERVICE }).catch(() => {});
    }
    if (android()) await ForegroundService.stopForegroundService().catch(() => {});
  }
  return {
    size: () => size,
    stop,
    async host({ onData, onDown }) {
      role = 'host';
      await ready('peripheral');
      // The plugin does not tell the server which MTU was negotiated, so stay at the 20-byte minimum.
      // One snapshot is about 10 packets.
      size = 20;
      await ble.addListener('gattCharacteristicWriteRequest', (e) => {
        if (e.characteristic.toLowerCase() === TO_HOST) onData(e.deviceId, e.value);
      });
      await ble.addListener('centralDisconnected', (e) => onDown(e.deviceId));
      await ble.addGattService({
        service: SERVICE,
        characteristics: [
          { uuid: TO_HOST, properties: { write: true } },
          { uuid: TO_JOIN, properties: { notify: true } },
        ],
      });
      // A device name would push the advertisement past its 31 bytes.
      await ble.startAdvertising({ services: [SERVICE], includeName: false });
    },
    async join({ onData, onDown }) {
      if (role !== 'join') {
        role = 'join';
        await ready('central');
      } else await ble.removeAllListeners();
      let found;
      const seen = new Promise((r) => (found = r));
      await ble.addListener('deviceScanned', (e) => found(e.device.deviceId));
      await ble.addListener('deviceDisconnected', (e) => onDown(e.deviceId));
      await ble.addListener('characteristicChanged', (e) => {
        if (e.characteristic.toLowerCase() === TO_JOIN) onData(e.deviceId, e.value);
      });
      await ble.startScan({ services: [SERVICE] });
      const id = await Promise.race([
        seen,
        sleep(15000).then(() => {
          throw fail('notfound');
        }),
      ]).finally(() => ble.stopScan());
      device = id;
      await within(ble.connect({ deviceId: id }), 10000);
      await within(ble.discoverServices({ deviceId: id }), 10000);
      let mtu = 23;
      try {
        mtu = (await within(ble.requestMtu({ deviceId: id, mtu: 185 }), 3000)).mtu || 23;
      } catch {
        /* keep the 20-byte minimum */
      }
      size = Math.max(20, Math.min(180, mtu - 3));
      await within(
        ble.startCharacteristicNotifications({ deviceId: id, service: SERVICE, characteristic: TO_JOIN }),
        10000,
      );
      return id;
    },
    async send(peer, value) {
      for (let i = 0; ; i++) {
        try {
          if (role === 'join')
            await within(
              ble.writeCharacteristic({ deviceId: peer, service: SERVICE, characteristic: TO_HOST, value }),
              5000,
            );
          else {
            await ble.notifyGattCharacteristicChanged({
              deviceId: peer,
              service: SERVICE,
              characteristic: TO_JOIN,
              value,
            });
            await sleep(15);
          }
          return;
        } catch (e) {
          if (i >= 4) throw e;
          await sleep(60);
        }
      }
    },
  };
}
