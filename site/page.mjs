// The landing page. One template, three languages.
const REPO = 'https://github.com/asmodeliy/rackpal';
const SITE = 'https://asmodeliy.github.io/rackpal/';
const APK = `${REPO}/releases/latest/download/Rackpal.apk`;

const NAMES = { en: 'English', zh: '简体中文', ko: '한국어' };
const TAGS = { en: 'en', zh: 'zh-CN', ko: 'ko' };
export const LANGS = Object.keys(NAMES);

const TEXT = {
  en: {
    unit: 'lb',
    title: 'Rackpal: a gym log that works offline',
    description: 'An open-source gym log for Android. No account and no server. Try it in the browser.',
    skip: 'Skip to content',
    h1: 'Know what you lifted last time.',
    lead: 'Rackpal is a gym log for Android. It shows last session’s sets, today’s target and the plates to load, then runs the rest timer. It works with no signal and has no account.',
    download: 'Download the APK',
    source: 'Source on GitHub',
    open: 'Open the demo',
    live: 'This is the app itself with made-up training data. Start the workout.',
    phone: 'Rackpal running in the browser',
    shot: 'Rackpal during a bench press set, with the rest timer running',
    platesTitle: 'Load the bar without doing math',
    platesText: 'Every barbell set lists the plates for one side. Change the weight and see.',
    less: 'Lighter',
    more: 'Heavier',
    side: 'Each side:',
    empty: 'Empty bar',
    units: 'Unit',
    partnerTitle: 'Two people, one bench',
    partnerText:
      'You don’t need a partner to use Rackpal. If you have one, the two phones pair over Bluetooth, and each shows the other’s set and rest time. No internet is involved.',
    steps: [
      'On Alex’s phone, tap “Train with a partner”, then “Start a pair”.',
      'On Sam’s phone, tap “Train with a partner”, then “Join nearby”, and type the code.',
      'Start a workout on both and finish a set.',
    ],
    startPair: 'Start both phones',
    pairNote:
      'On this page a browser channel stands in for Bluetooth. The rest is the same code as in the app.',
    pairSmall: 'The two-phone demo needs a wider screen.',
    alex: 'Alex’s phone',
    sam: 'Sam’s phone',
    featuresTitle: 'What else it does',
    features: [
      [
        'howto',
        'New to lifting?',
        'All 58 exercises have drawings and notes on how to set up, how to move, what to watch for and how heavy to start. A one-page guide explains sets, reps and rest.',
      ],
      [
        'history',
        'Weekly sets, by muscle',
        'A body map shows which muscles got enough sets this week and which are behind.',
      ],
      [
        'routine',
        'A routine from your answers',
        'Pick a goal, days per week and your equipment. A set of rules drafts the week, and you can edit all of it.',
      ],
    ],
    shots: {
      howto: 'How to do a bench press: drawings and setup notes',
      history: 'Calendar and body map of weekly sets',
      routine: 'Weekly routine from Monday to Sunday',
    },
    upTitle: 'It is slow to say “go up”',
    upText:
      'The next weight appears only after at least two sets at your top weight, all hitting their reps with one or more left in the tank. One good set is not enough.',
    dataTitle: 'Your log stays on your phone',
    dataText:
      'There is no server to send it to. The food list is stored in the app too. You can export everything as one file.',
    dataAi:
      'The AI coach is optional and uses your own API key. It sends data only when you ask it a question.',
    getTitle: 'Get it',
    getText: 'Android 8 or newer. It is not in any app store, so Android will ask you to allow the install.',
    status:
      'This is a personal project. Pairing passes its tests and works in the demo, but it has not been confirmed on two physical phones yet.',
    also: 'Runs in English, Chinese, Korean, Japanese, Spanish, French, German and Portuguese, in lb or kg.',
    license: 'MIT code. Drawings CC BY-SA 4.0.',
    notices: 'Third-party notices',
  },
  zh: {
    unit: 'kg',
    title: 'Rackpal：离线可用的健身记录',
    description: '开源的安卓健身记录应用。无需账号，没有服务器。可以直接在浏览器里试用。',
    skip: '跳到正文',
    h1: '上次练了多重，一看就知道。',
    lead: 'Rackpal 是一款安卓健身记录应用。它显示上次的每一组、今天的目标和要装的杠铃片，并负责组间计时。没有信号也能用，不需要账号。',
    download: '下载 APK',
    source: 'GitHub 源代码',
    open: '打开演示',
    live: '这就是应用本身，训练数据是虚构的。点“开始训练”试试。',
    phone: '在浏览器中运行的 Rackpal',
    shot: '卧推过程中的 Rackpal，组间计时正在进行',
    platesTitle: '装片不用心算',
    platesText: '每一组杠铃动作都会列出单侧要装的片。改一下重量看看。',
    less: '减重',
    more: '加重',
    side: '每侧：',
    empty: '空杆',
    units: '单位',
    partnerTitle: '两个人，一张卧推凳',
    partnerText:
      '一个人也能正常使用 Rackpal。如果有搭档，两部手机可以用蓝牙配对，互相看到对方的组数和休息时间，全程不需要网络。',
    steps: [
      '在 Alex 的手机上点“和搭档一起练”，再点“创建配对”。',
      '在 Sam 的手机上点“和搭档一起练”，再点“加入附近”，输入配对码。',
      '两边都开始训练，完成一组看看。',
    ],
    startPair: '启动两部手机',
    pairNote: '本页用浏览器通道代替蓝牙，其余代码与应用相同。',
    pairSmall: '双手机演示需要更宽的屏幕。',
    alex: 'Alex 的手机',
    sam: 'Sam 的手机',
    featuresTitle: '其他功能',
    features: [
      [
        'howto',
        '刚开始健身也能用',
        '58 个动作都配有插图，并说明怎么准备、怎么做、要注意什么、第一次用多重。还有一页入门说明，讲清组数、次数和休息。',
      ],
      ['history', '按肌群统计每周组数', '人体图显示本周哪些肌群练够了，哪些还不够。'],
      ['routine', '按你的条件排计划', '选择目标、每周天数和器械，应用按固定规则排出一周计划，每一项都能改。'],
    ],
    shots: {
      howto: '卧推的动作说明：插图和准备姿势',
      history: '日历和每周组数人体图',
      routine: '周一到周日的训练计划',
    },
    upTitle: '不会轻易叫你加重',
    upText: '用最大重量至少完成两组、每组都做满次数并且还有余力，才会建议下一个重量。只有一组好不算。',
    dataTitle: '记录只留在你的手机里',
    dataText: '没有服务器可以上传。食物数据也存在应用里。全部数据可以导出为一个文件。',
    dataAi: 'AI 教练是可选功能，使用你自己的 API 密钥。只有在你提问时才会发送数据。',
    getTitle: '安装',
    getText: '需要 Android 8 或更高版本。没有上架应用商店，安装时系统会请你允许。',
    status: '这是个人项目。配对功能通过了测试，也能在演示中使用，但还没有在两部真实手机上确认过。',
    also: '支持中文、英文、韩文、日文、西班牙文、法文、德文和葡萄牙文，可用公斤或磅。',
    license: '代码采用 MIT，动作插图采用 CC BY-SA 4.0。',
    notices: '第三方声明',
  },
  ko: {
    unit: 'kg',
    title: 'Rackpal: 오프라인 운동 기록 앱',
    description:
      '오픈소스 안드로이드 운동 기록 앱. 계정도 서버도 없습니다. 브라우저에서 바로 써 볼 수 있습니다.',
    skip: '본문으로 건너뛰기',
    h1: '지난번에 몇 kg 들었는지 바로 보입니다.',
    lead: 'Rackpal은 안드로이드 운동 기록 앱입니다. 지난번 세트와 오늘 목표, 끼울 원판을 보여 주고 쉬는 시간을 잽니다. 신호가 없어도 되고 계정도 없습니다.',
    download: 'APK 내려받기',
    source: 'GitHub 소스',
    open: '데모 열기',
    live: '가짜 운동 기록을 넣은 실제 앱입니다. 운동을 시작해 보세요.',
    phone: '브라우저에서 실행 중인 Rackpal',
    shot: '벤치프레스 세트 중 쉬는 시간을 재는 Rackpal 화면',
    platesTitle: '원판 계산은 앱이 합니다',
    platesText: '바벨 세트마다 한쪽에 끼울 원판이 나옵니다. 무게를 바꿔 보세요.',
    less: '가볍게',
    more: '무겁게',
    side: '한쪽에:',
    empty: '빈 봉',
    units: '단위',
    partnerTitle: '벤치 하나, 두 사람',
    partnerText:
      '혼자 쓰는 앱이지만 파트너와 같이 쓸 수도 있습니다. 두 폰을 블루투스로 연결하면 서로의 세트와 쉬는 시간이 보입니다. 인터넷은 쓰지 않습니다.',
    steps: [
      'Alex의 폰에서 “파트너와 같이”, “방 만들기”를 차례로 누르세요.',
      'Sam의 폰에서 “파트너와 같이”, “참여”를 누르고 코드를 넣으세요.',
      '양쪽에서 운동을 시작하고 한 세트를 끝내 보세요.',
    ],
    startPair: '두 폰 켜기',
    pairNote: '이 페이지에서는 블루투스 대신 브라우저 채널을 씁니다. 나머지는 앱과 같은 코드입니다.',
    pairSmall: '두 폰 데모는 더 넓은 화면에서 볼 수 있습니다.',
    alex: 'Alex의 폰',
    sam: 'Sam의 폰',
    featuresTitle: '이런 기능도 있습니다',
    features: [
      [
        'howto',
        '운동이 처음이어도 됩니다',
        '58개 운동마다 그림이 있고, 준비, 동작, 주의할 점, 처음 들 무게를 적어 두었습니다. 세트와 횟수, 휴식이 무엇인지 알려 주는 안내 페이지도 있습니다.',
      ],
      ['history', '근육별 주간 세트 수', '이번 주에 충분히 한 근육과 모자란 근육을 몸 그림에 표시합니다.'],
      [
        'routine',
        '답한 대로 짜 주는 루틴',
        '목표, 주당 일수, 장비를 고르면 정해진 규칙으로 일주일을 짭니다. 전부 고칠 수 있습니다.',
      ],
    ],
    shots: {
      howto: '벤치프레스 하는 법: 그림과 준비 자세',
      history: '달력과 주간 세트 몸 그림',
      routine: '월요일부터 일요일까지의 루틴',
    },
    upTitle: '증량은 천천히 권합니다',
    upText:
      '최고 무게로 두 세트 이상, 모두 목표 횟수를 채우고 한 번 이상 더 할 수 있었을 때만 다음 무게를 보여 줍니다. 한 세트 잘된 걸로는 권하지 않습니다.',
    dataTitle: '기록은 폰에만 남습니다',
    dataText:
      '보낼 서버가 없습니다. 음식 목록도 앱 안에 있습니다. 전체 기록은 파일 하나로 내보낼 수 있습니다.',
    dataAi: 'AI 코치는 선택 기능이고 본인의 API 키를 씁니다. 질문할 때만 데이터를 보냅니다.',
    getTitle: '설치',
    getText: 'Android 8 이상에서 됩니다. 스토어에 없는 앱이라 설치할 때 허용을 묻습니다.',
    status:
      '개인 프로젝트입니다. 파트너 연결은 테스트와 데모에서는 되지만, 실제 폰 두 대로는 아직 확인하지 못했습니다.',
    also: '한국어, 영어, 중국어, 일본어, 스페인어, 프랑스어, 독일어, 포르투갈어를 지원하고 kg과 lb를 씁니다.',
    license: '코드는 MIT, 운동 그림은 CC BY-SA 4.0입니다.',
    notices: '외부 자료 고지',
  },
};

// Opens the visitor's language, unless they came here from the language links.
const LANGUAGE_REDIRECT = `
<script>
if (!document.referrer.startsWith(location.origin + location.pathname)) {
  const language = navigator.language.slice(0, 2);
  if (language === 'zh' || language === 'ko') location.replace(language + '/');
}
</script>`;

export function page(lang) {
  const t = TEXT[lang];
  const base = lang === 'en' ? '' : '../';
  const demo = (who = '') => `${base}demo/?lang=${lang}&unit=${t.unit}${who}`;
  const home = (code) => (code === 'en' ? base || './' : `${base}${code}/`);
  const actions = `<div class="actions"><a class="button" href="${APK}">${t.download}</a><a class="button line" href="${REPO}">${t.source}</a></div>`;
  return `<!doctype html>
<html lang="${TAGS[lang]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${t.title}</title>
<meta name="description" content="${t.description}">
<meta name="theme-color" content="#f4c62f">
<meta property="og:title" content="${t.title}">
<meta property="og:description" content="${t.description}">
<meta property="og:image" content="${SITE}media/social.png">
<meta name="twitter:card" content="summary_large_image">
${LANGS.map((code) => `<link rel="alternate" hreflang="${TAGS[code]}" href="${SITE}${code === 'en' ? '' : `${code}/`}">`).join('\n')}
<link rel="icon" href="${base}icon.svg">${lang === 'en' ? LANGUAGE_REDIRECT : ''}
<link rel="preload" href="${base}fonts/league-gothic-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${base}site.css">
</head>
<body>
<a class="skip" href="#main">${t.skip}</a>
<div class="hero">
  <header>
    <span class="brand"><img src="${base}icon.svg" width="36" height="36" alt="">Rackpal</span>
    <nav aria-label="Language">${LANGS.map((code) => `<a href="${home(code)}" lang="${TAGS[code]}"${code === lang ? ' aria-current="page"' : ''}>${NAMES[code]}</a>`).join('')}</nav>
  </header>
  <main id="main" class="opening">
    <div class="words">
      <h1>${t.h1}</h1>
      <p class="lead">${t.lead}</p>
      ${actions}
    </div>
    <figure class="try">
      <a class="phone poster" href="${demo()}" data-frame="${demo()}" data-title="${t.phone}"><img src="${base}media/live-${t.unit}-${lang}.webp" width="780" height="1688" alt="${t.shot}"></a>
      <figcaption><span class="wide-only">${t.live}</span><a class="narrow-only button line" href="${demo()}">${t.open}</a></figcaption>
    </figure>
  </main>
</div>

<section class="plates" aria-labelledby="plates">
  <div class="words">
    <h2 id="plates">${t.platesTitle}</h2>
    <p>${t.platesText}</p>
  </div>
  <div class="bar" data-unit="${t.unit}" data-side="${t.side}" data-empty="${t.empty}">
    <div class="rack" aria-hidden="true"><i class="sleeve"></i><span class="load"></span><i class="shaft"></i></div>
    <div class="dial">
      <button type="button" data-step="-1" aria-label="${t.less}">−</button>
      <output aria-live="polite"><b></b><span></span></output>
      <button type="button" data-step="1" aria-label="${t.more}">+</button>
      <fieldset><legend>${t.units}</legend>${['kg', 'lb'].map((unit) => `<label><input type="radio" name="unit" value="${unit}"${unit === t.unit ? ' checked' : ''}>${unit}</label>`).join('')}</fieldset>
    </div>
  </div>
</section>

<section class="partner" aria-labelledby="partner">
  <div class="words">
    <h2 id="partner">${t.partnerTitle}</h2>
    <p>${t.partnerText}</p>
    <ol class="wide-only">${t.steps.map((step) => `<li>${step}</li>`).join('')}</ol>
    <button type="button" class="button wide-only" id="start-pair">${t.startPair}</button>
    <p class="note wide-only">${t.pairNote}</p>
    <p class="note narrow-only">${t.pairSmall}</p>
  </div>
  <div class="pair">
    <figure><div class="phone" data-frame="${demo('&pair&as=Alex')}" data-title="${t.alex}"><img src="${base}media/pair-alex-${lang}.webp" width="780" height="1688" alt="" loading="lazy"></div><figcaption>${t.alex}</figcaption></figure>
    <figure><div class="phone" data-frame="${demo('&pair&as=Sam')}" data-title="${t.sam}"><img src="${base}media/pair-sam-${lang}.webp" width="780" height="1688" alt="" loading="lazy"></div><figcaption>${t.sam}</figcaption></figure>
  </div>
</section>

<section class="week" aria-labelledby="week">
  <h2 id="week">${t.featuresTitle}</h2>
  ${t.features
    .map(
      ([shot, name, text]) => `<div class="feature">
    <div class="crop"><img src="${base}media/${shot}-${lang}.webp" width="780" height="1688" alt="${t.shots[shot]}" loading="lazy"></div>
    <div><h3>${name}</h3><p>${text}</p></div>
  </div>`,
    )
    .join('\n  ')}
</section>

<section class="slow" aria-labelledby="up">
  <h2 id="up">${t.upTitle}</h2>
  <p>${t.upText}</p>
</section>

<section class="data" aria-labelledby="data">
  <h2 id="data">${t.dataTitle}</h2>
  <div><p>${t.dataText}</p><p>${t.dataAi}</p></div>
</section>

<section class="get" aria-labelledby="get">
  <div>
    <h2 id="get">${t.getTitle}</h2>
    <p>${t.getText}</p>
    ${actions}
  </div>
  <div class="small"><p>${t.also}</p><p>${t.status}</p></div>
</section>

<footer><p>${t.license} <a href="${REPO}/blob/main/THIRD_PARTY_NOTICES.md">${t.notices}</a></p></footer>
<script src="${base}site.js"></script>
</body>
</html>
`;
}
