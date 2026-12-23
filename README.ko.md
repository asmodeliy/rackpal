<h1 align="center"><img src="site/icon.svg" width="56" height="56" alt="" valign="middle">&nbsp; Rackpal</h1>

<p align="center">
  <a href="https://github.com/asmodeliy/rackpal/actions/workflows/ci.yml"><img src="https://github.com/asmodeliy/rackpal/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/Android-8%2B-3ddc84?logo=android&logoColor=white" alt="Android 8+">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT"></a>
</p>

<p align="center"><a href="README.md">English</a> · <a href="README.zh-CN.md">简体中文</a> · 한국어</p>

<h2 align="center">지난번에 몇 kg 들었는지 바로 보입니다.</h2>

<p align="center">안드로이드 운동 기록 앱. 계정도 서버도 없고, 신호가 없어도 됩니다.</p>

<h3 align="center"><a href="https://asmodeliy.github.io/rackpal/ko/">브라우저에서 써 보기</a> · <a href="https://github.com/asmodeliy/rackpal/releases/latest">APK 내려받기</a> · <a href="docs/demo.mp4">영상 보기 (31초)</a></h3>

<p align="center"><a href="docs/demo.mp4"><img src="docs/demo.webp" width="880" alt="Rackpal 데모: 세트 기록, 주간 운동량, 나란히 놓인 두 폰"></a></p>

## 기능

<table>
<tr>
<td width="50%" valign="top">

### 지난번, 오늘, 다음

운동마다 지난번 세트, 오늘 목표, 봉 한쪽에 끼울 원판이 먼저 나옵니다. 최고 무게로 두 세트 이상, 모두 목표 횟수를 채우고 한 번 이상 더 할 수 있었을 때만 다음 무게를 권합니다. 세트를 끝내면 쉬는 시간을 잽니다.

</td>
<td width="50%"><img src="docs/set.webp" width="100%" alt="벤치프레스 225 lb를 230 lb로 올리고 세트를 끝내자 쉬는 시간이 시작되는 화면"></td>
</tr>
<tr>
<td width="50%" valign="top">

### 처음 하는 사람을 위한 설명

58개 운동마다 그림이 있고, 준비, 동작, 주의할 점, 처음 들 무게를 적어 두었습니다. 세트와 횟수, 워밍업, 휴식을 설명하는 안내 페이지도 있습니다.

</td>
<td width="50%"><img src="docs/howto.webp" width="100%" alt="벤치프레스 하는 법: 그림과 준비 자세"></td>
</tr>
<tr>
<td width="50%" valign="top">

### 근육별 주간 세트 수

이번 주에 한 세트와 계획한 세트를 목표 범위와 비교합니다. 모자란 근육은 몸 그림에 표시됩니다.

</td>
<td width="50%"><img src="docs/muscles.webp" width="100%" alt="앞뒤 몸 그림과 근육별 주간 세트 수"></td>
</tr>
<tr>
<td width="50%" valign="top">

### 답한 대로 짜 주는 루틴

목표, 주당 일수, 장비를 고르면 일주일 루틴을 짭니다. AI가 아니라 정해진 규칙이고, 전부 고칠 수 있습니다.

</td>
<td width="50%"><img src="docs/routine.webp" width="100%" alt="월요일부터 일요일까지의 루틴"></td>
</tr>
<tr>
<td width="50%" valign="top">

### 파트너가 있으면 폰 두 대로

혼자 쓰는 앱입니다. 같이 운동하는 사람이 있으면 블루투스로 연결할 수 있습니다. 한쪽에 뜬 네 자리 코드를 다른 쪽에 넣으면 서로의 운동, 무게, 쉬는 시간이 보이고 보조를 부를 수 있습니다. 코드는 [`src/partner/`](src/partner/)에 있습니다.

</td>
<td width="50%"><img src="docs/partner.webp" width="100%" alt="두 폰을 연결한 뒤 한쪽에 Sam이 보조를 기다린다고 뜨는 화면"></td>
</tr>
</table>

## 그 밖의 기능

- 앱에 들어 있는 USDA 음식 목록으로 식사를 기록하고, 체중과 사진도 남깁니다.
- 한국어, 영어, 중국어, 일본어, 스페인어, 프랑스어, 독일어, 포르투갈어를 지원하고 kg과 lb를 씁니다.
- 전체 기록을 파일 하나로 내보내고 다시 가져올 수 있습니다.
- AI 코치는 선택 기능입니다. Gemini, OpenAI, Anthropic 또는 호환 서비스의 본인 API 키를 씁니다. 키는 폰의 보안 저장소에 두고, 질문할 때만 데이터를 보냅니다.

## 어려웠던 부분

**서버 없이 두 폰 연결.** 한 폰이 블루투스 LE 주변기기로 신호를 내보내고 다른 폰이 접속합니다. 패킷이 20바이트까지 작아질 수 있어서, 메시지를 JSON 한 줄로 만들어 잘라 보내고 줄바꿈에서 다시 합칩니다 ([`frame.js`](src/partner/frame.js)).

**서로 다른 시계.** 두 폰의 시각은 대개 조금씩 다릅니다. 그래서 휴식이 끝나는 시각 대신 남은 초를 보내고, 받은 폰이 자기 시계로 셉니다 ([`link.js`](src/partner/link.js)).

**다른 폰에서 온 데이터.** 받은 값은 전부 믿지 않는 입력으로 다룹니다. 글자는 길이를 자르고, 숫자는 범위를 확인하고, 모르는 값은 버립니다.

**기록을 잃지 않기.** 데이터는 JSON 문서 하나입니다. 저장할 때 임시 파일에 먼저 쓴 뒤 이름을 바꿔 덮습니다. 파일이 있는데 읽히지 않으면 빈 기록으로 시작하지 않고 알려줍니다 ([`native.js`](src/services/native.js)).

## 실행

Node 24 이상이 필요합니다.

```bash
npm ci
```

```bash
npm run demo
```

http://127.0.0.1:8056 에서 소개 페이지와 브라우저 데모가 열립니다. 두 폰 데모의 파트너 코드는 실제 그대로이고, 블루투스 자리만 브라우저 채널로 바꿨습니다.

안드로이드 앱을 빌드하려면 JDK 21과 Android SDK도 필요합니다. APK는 `android/app/build/outputs/apk/debug/`에 생깁니다.

```bash
npm run apk
```

## 테스트

`npm test`는 계산, 번역, 파트너 연결을 확인합니다. 연결이 끊기는 경우와 잘못된 입력도 포함합니다.

`npm run ui-check`는 헤드리스 크롬으로 모든 화면을 8개 언어, 두 단위, 두 너비로 엽니다. 넘침, 잘린 글자, 빠진 번역, 낮은 대비, 작은 터치 영역, 페이지 오류가 있으면 실패합니다.

## 구조

```
src/core/      계산, 루틴 초안, 데이터 형식
src/partner/   블루투스 전송, 패킷, 연결 프로토콜
src/services/  파일, 알림, 식품 검색, AI 서비스
src/ui/        화면
src/i18n/      8개 언어 문구
www/           페이지, 스타일, 그림, 식품 데이터
site/          세 언어로 된 소개 페이지
tools/         데모, 화면 검사, 데이터 생성
```

UI 프레임워크 없이 순수 JavaScript로 만들어 esbuild로 묶고, Capacitor로 폰 앱에 담았습니다.

## 상태

개인 프로젝트이고 스토어에는 없습니다. 파트너 연결은 테스트를 통과하고 데모에서 동작하지만, 실제 폰 두 대로는 아직 확인하지 못했습니다. iOS 프로젝트는 시뮬레이터용으로만 빌드합니다.

## 라이선스

코드는 [MIT](LICENSE)입니다. 운동 그림은 CC BY-SA 4.0, 식품 데이터는 퍼블릭 도메인입니다. 자세한 내용은 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)에 있습니다.
