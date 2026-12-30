import { Locale } from '@iyulab/components/utilities/locale';

/**
 * `@iyulab/chat-components` 의 화면 문자열 — **영어 기본 + 로케일 레지스트리**.
 *
 * 리터럴을 영어로만 두지 않고 레지스트리를 두는 이유는 이 리포가 채택한 표준이 *"영어 기본 **+ 레지스트리**"*
 * 이기 때문이다 — 영어 리터럴만으로는 한국어 앱이 그 문구를 되돌릴 방법이 없다. 화면에 나가는 새 문자열은 여기로 온다.
 */
export type ChatMessageKey =
  | 'canvasUnavailable'
  | 'previousReference'
  | 'nextReference'
  | 'closePreview'
  | 'closeLightbox'
  | 'previousImage'
  | 'nextImage'
  | 'sendMessage'
  | 'stopGenerating'
  | 'fullScreen'
  | 'remove'
  | 'pngDownload'
  | 'jsonDownload'
  | 'search' | 'searchLabel'
  | 'rowCount'
  | 'excelDownload'
  | 'csvDownload'
  | 'openImage'
  | 'previewFile'
  | 'imageBlocked'
  | 'imageBlockedNamed'
  | 'opensInNewTab'
  | 'textBlock'
  | 'promptInput'
  | 'refTypeWeb' | 'refTypeDocument'
  | 'references'
  | 'authorUser' | 'authorAssistant' | 'authorSystem' | 'speakerPrefix'
  | 'pickerLabel' | 'pickerCount' | 'pickerNoMatch'
  // 도구 호출 · 추론의 줄
  | 'stepRunning'
  | 'stepDone'
  | 'stepFailed'
  | 'stepDenied'
  | 'stepStopped'
  | 'toolUsedOnce'
  | 'toolsUsed'
  | 'usingTools'
  | 'callNumber'
  | 'failedCount'
  | 'deniedCount'
  | 'toolInput'
  | 'toolOutput'
  | 'showRest'
  | 'thinking'
  | 'thought'
  | 'durationSeconds'
  | 'durationMinutes'
  | 'stillWorking'
  // 스레드
  | 'conversation'
  | 'questionAndAnswer'
  | 'readAs'
  | 'answerReady'
  | 'answerStopped'
  | 'answerInterrupted'
  | 'answerFailed'
  | 'askAgain'
  | 'copyAnswer'
  | 'stopAnswer'
  | 'stepCount'
  | 'showSteps'
  | 'hideSteps'
  | 'toLatest'
  | 'openFailed'
  | 'openAgain'
  | 'openingConversation'
  | 'generating'
  // 자료와 문서에서 온 답 · 평가
  | 'editQuestion'
  | 'followUps'
  | 'periodIgnored'
  | 'periodIgnoredHint'
  | 'addPeriod'
  | 'periodIsNow'
  | 'textWithheld'
  | 'partOfRows'
  | 'firstRowsOnly'
  | 'totalsOfAll'
  | 'total'
  | 'passagesFound'
  | 'passagesOnly'
  | 'rateGood'
  | 'rateBad'
  | 'ratedGood'
  | 'ratedBad'
  | 'ratedBadFor'
  | 'ratingQuestion'
  | 'ratingMore'
  | 'ratingSend'
  | 'ratingClose'
  // 물음
  | 'askWaiting'
  | 'askAnswered'
  | 'askClosed'
  | 'askNotSent'
  | 'askWrite'
  | 'askDetail'
  // 대화 목록 · 셸
  | 'conversations'
  | 'newConversation'
  | 'findConversation'
  | 'noConversations'
  | 'noConversationMatches'
  | 'listFailed'
  | 'readAgain'
  | 'listMoreFailed'
  | 'renameFailed'
  | 'removeFailed'
  | 'loadingConversations'
  | 'conversationMenu'
  | 'rename'
  | 'delete'
  | 'save'
  | 'cancel'
  | 'conversationTitle'
  | 'removeQuestion'
  | 'answeringNow'
  | 'dayToday' | 'dayYesterday' | 'dayWeek' | 'dayMonth' | 'dayOlder'
  | 'greeting'
  | 'closeList'
  // 엔진이 그리는 블록
  | 'diagram'
  | 'blockNotDrawn'
  | 'putInMessage'
  | 'formGoesToMessage'
  | 'yes'
  | 'no';

export const messages = Locale.namespace<ChatMessageKey>('@iyulab/chat-components');

messages.register('en', {
  canvasUnavailable: 'Canvas 2D context is unavailable.',
  previousReference: 'Previous reference',
  nextReference: 'Next reference',
  closePreview: 'Close preview',
  closeLightbox: 'Close',
  previousImage: 'Previous image',
  nextImage: 'Next image',
  sendMessage: 'Send message',
  stopGenerating: 'Stop generating',
  fullScreen: 'Full screen',
  remove: 'Remove',
  pngDownload: 'PNG Download',
  jsonDownload: 'JSON Download',
  search: 'Search...',
  searchLabel: 'Search rows',
  textBlock: 'Text',
  // `u-prompt` 입력창의 접근성 이름 — 호스트에 `aria-label` 이 없을 때.
  promptInput: 'Message',
  // `u-ref-card` 머리의 유형 배지(화면에서는 대문자로 그린다).
  refTypeWeb: 'Web',
  refTypeDocument: 'Document',
  references: 'References',
  // ⚠보간 키 — `text('rowCount', { shown, total })`. `{name}` 치환은 `Locale` 이 이미
  //   지원한다(`interpolate`), 그래서 함수형 등록 같은 새 표면이 필요 없다.
  rowCount: '{shown} / {total} Rows',
  excelDownload: 'Excel Download',
  csvDownload: 'CSV Download',
  // ⚠보간 키 — 이미지 대체 텍스트가 없을 때 썸네일 버튼의 이름. `{index}` 는 1부터.
  openImage: 'Open image {index}',
  previewFile: 'Preview {name}',
  // 이미지 출처 정책(`setAllowedImagePrefixes`)이 막은 이미지 자리. `{name}` 은 대체 텍스트.
  imageBlocked: 'Image blocked',
  imageBlockedNamed: 'Image blocked: {name}',
  // 새 창으로 여는 링크의 접근성 이름 끝에 붙는다(화면에는 보이지 않는다).
  opensInNewTab: '(opens in a new tab)',
  // 메시지 발화자 — 보조기기에 본문 앞에 읽힌다(화면에는 보이지 않는다). `speakerPrefix` 의 `{name}` 이 그 이름.
  authorUser: 'You',
  authorAssistant: 'AI assistant',
  authorSystem: 'System',
  speakerPrefix: '{name}:',
  // `u-prompt` 의 고르는 목록 — 이름(`label` 이 없을 때) · 찾은 수(보조기기에만) · 맞는 것이 없을 때.
  pickerLabel: 'Suggestions',
  pickerCount: 'Suggestions: {count}',
  pickerNoMatch: 'Nothing matches “{query}”',
  // 도구 호출 · 추론의 줄.
  stepRunning: 'Running',
  stepDone: 'Done',
  stepFailed: 'Failed',
  stepDenied: 'Not allowed',
  stepStopped: 'Stopped',
  toolUsedOnce: 'Used a tool once',
  toolsUsed: 'Used tools {count} times',
  usingTools: 'Using tools',
  callNumber: 'call {n}',
  failedCount: '{count} failed',
  deniedCount: '{count} not allowed',
  toolInput: 'Input',
  toolOutput: 'Output',
  showRest: 'Show {count} more characters',
  thinking: 'Thinking',
  thought: 'Thought',
  durationSeconds: '{s} s',
  durationMinutes: '{m} min {s} s',
  stillWorking: 'Still working · {time}',
  // 스레드.
  conversation: 'Conversation',
  questionAndAnswer: 'Question and answer',
  readAs: 'Read as:',
  answerReady: 'The answer is ready',
  answerStopped: 'You stopped this answer.',
  answerInterrupted: 'The connection was lost before the answer was complete.',
  answerFailed: 'No answer could be given.',
  askAgain: 'Ask again',
  copyAnswer: 'Copy the answer',
  stopAnswer: 'Stop',
  stepCount: '{count} steps',
  showSteps: 'Show the steps',
  hideSteps: 'Hide the steps',
  toLatest: 'To the latest',
  openFailed: 'This conversation could not be opened.',
  openAgain: 'Open again',
  openingConversation: 'Opening the conversation',
  // 응답이 만들어지는 동안 로더의 이름.
  generating: 'Generating a response',
  // 자료와 문서에서 온 답 · 평가.
  editQuestion: 'Correct and ask again',
  followUps: 'Ask next',
  periodIgnored: 'This answer is not limited to the period you asked about.',
  periodIgnoredHint: 'Name the period and ask again.',
  addPeriod: 'Add a period',
  periodIsNow: 'The period you asked about includes today, so this is the state right now.',
  textWithheld: 'The figures in the text could not be matched with the data, so the text was withheld.',
  partOfRows: 'Showing {shown} of {total} rows',
  firstRowsOnly: 'Showing the first {shown} rows only',
  totalsOfAll: 'the totals cover every row',
  total: 'Total',
  passagesFound: 'Passages found: {count} · cited in the answer: {cited}',
  passagesOnly: 'Passages found: {count}',
  rateGood: 'Good answer',
  rateBad: 'Bad answer',
  ratedGood: 'You said this helped',
  ratedBad: 'You said this did not help',
  ratedBadFor: 'You said: “{reason}”',
  ratingQuestion: 'What was wrong?',
  ratingMore: 'Anything to add (optional)',
  ratingSend: 'Send',
  ratingClose: 'Close',
  // 물음.
  askWaiting: 'Your answer is needed: {prompt}',
  askAnswered: 'Your answer was received',
  askClosed: 'This ended before it was answered.',
  askNotSent: 'Your answer could not be sent. Choose again.',
  askWrite: 'Write an answer',
  askDetail: 'Details',
  // 대화 목록 · 셸.
  conversations: 'Conversations',
  newConversation: 'New conversation',
  findConversation: 'Find by title',
  noConversations: 'No conversations yet. Ask your first question.',
  noConversationMatches: 'No conversation has “{search}” in its title.',
  listFailed: 'The conversations could not be read.',
  readAgain: 'Read again',
  listMoreFailed: 'The older conversations could not be read.',
  renameFailed: 'The new name could not be saved.',
  removeFailed: 'The conversation could not be deleted.',
  loadingConversations: 'Reading the conversations',
  conversationMenu: 'Menu of “{title}”',
  rename: 'Rename',
  delete: 'Delete',
  save: 'Save',
  cancel: 'Cancel',
  conversationTitle: 'Conversation title',
  removeQuestion: 'Delete this conversation? It cannot be brought back.',
  answeringNow: 'Answering',
  dayToday: 'Today',
  dayYesterday: 'Yesterday',
  dayWeek: 'Last 7 days',
  dayMonth: 'Last 30 days',
  dayOlder: 'Older',
  greeting: 'What would you like to know?',
  closeList: 'Close the list',
  // 엔진이 그리는 블록 — 옆으로 미는 도식의 이름 · 선언을 그리지 못했을 때.
  diagram: 'Diagram',
  blockNotDrawn: 'This could not be drawn. Here is what was written.',
  // 서식 — 적은 것은 입력창으로 가고, 보내는 것은 사람이 거기서 한다.
  putInMessage: 'Put in the message',
  formGoesToMessage: 'You can check it there before sending.',
  yes: 'Yes',
  no: 'No',
});

messages.register('ko', {
  canvasUnavailable: 'Canvas 2D context를 가져올 수 없습니다.',
  previousReference: '이전 참조',
  nextReference: '다음 참조',
  closePreview: '미리보기 닫기',
  closeLightbox: '닫기',
  previousImage: '이전 이미지',
  nextImage: '다음 이미지',
  sendMessage: '메시지 보내기',
  stopGenerating: '생성 중지',
  fullScreen: '전체 화면',
  remove: '제거',
  pngDownload: 'PNG 다운로드',
  jsonDownload: 'JSON 다운로드',
  search: '검색...',
  searchLabel: '행 검색',
  textBlock: '텍스트',
  promptInput: '메시지 입력',
  refTypeWeb: '웹',
  refTypeDocument: '문서',
  references: '참조',
  rowCount: '{shown} / {total} 행',
  excelDownload: 'Excel 다운로드',
  csvDownload: 'CSV 다운로드',
  openImage: '이미지 {index} 열기',
  previewFile: '{name} 미리보기',
  imageBlocked: '차단된 이미지',
  imageBlockedNamed: '차단된 이미지: {name}',
  opensInNewTab: ', 새 창에서 열림',
  authorUser: '나',
  authorAssistant: 'AI 어시스턴트',
  authorSystem: '시스템',
  speakerPrefix: '{name}:',
  pickerLabel: '고를 것',
  pickerCount: '{count}개',
  pickerNoMatch: '«{query}» 에 맞는 것이 없습니다',
  stepRunning: '하는 중',
  stepDone: '끝남',
  stepFailed: '실패',
  stepDenied: '허락하지 않음',
  stepStopped: '멈춤',
  toolUsedOnce: '도구 1번 씀',
  toolsUsed: '도구 {count}번 씀',
  usingTools: '도구를 쓰는 중',
  callNumber: '{n}번째',
  failedCount: '실패 {count}',
  deniedCount: '허락하지 않음 {count}',
  toolInput: '넣은 것',
  toolOutput: '나온 것',
  showRest: '나머지 {count}자 보기',
  thinking: '생각하는 중',
  thought: '생각함',
  durationSeconds: '{s}초',
  durationMinutes: '{m}분 {s}초',
  stillWorking: '아직 하는 중 · {time}',
  conversation: '대화',
  questionAndAnswer: '질문과 답',
  readAs: '이렇게 읽었습니다:',
  answerReady: '답이 왔습니다',
  answerStopped: '답을 멈췄습니다.',
  answerInterrupted: '답이 다 오기 전에 연결이 끊겼습니다.',
  answerFailed: '답하지 못했습니다.',
  askAgain: '다시 묻기',
  copyAnswer: '답 복사',
  stopAnswer: '멈추기',
  stepCount: '{count}단계',
  showSteps: '과정 보기',
  hideSteps: '과정 접기',
  toLatest: '맨 아래로',
  openFailed: '이 대화를 열지 못했습니다.',
  openAgain: '다시 열기',
  openingConversation: '대화를 여는 중',
  generating: '응답 생성 중',
  editQuestion: '고쳐서 다시 묻기',
  followUps: '이어서 물어보기',
  periodIgnored: '이 답은 물어본 기간으로 한정되지 않았습니다.',
  periodIgnoredHint: '기간을 넣어 다시 물어보세요.',
  addPeriod: '기간 넣어 다시 묻기',
  periodIsNow: '물어본 기간에 오늘이 들어 있어 지금 상태로 답했습니다.',
  textWithheld: '글의 숫자를 자료와 맞춰 보지 못해 글을 거뒀습니다.',
  partOfRows: '{total}행 가운데 {shown}행을 보입니다',
  firstRowsOnly: '앞의 {shown}행만 보입니다',
  totalsOfAll: '합계는 전체 행의 값입니다',
  total: '합계',
  passagesFound: '찾은 구절 {count}개 · 답이 인용한 것 {cited}개',
  passagesOnly: '찾은 구절 {count}개',
  rateGood: '좋아요',
  rateBad: '별로예요',
  ratedGood: '도움이 됐다고 알렸습니다',
  ratedBad: '별로라고 알렸습니다',
  ratedBadFor: '«{reason}» — 이렇게 알렸습니다',
  ratingQuestion: '무엇이 별로였나요?',
  ratingMore: '더 적을 것(선택)',
  ratingSend: '보내기',
  ratingClose: '닫기',
  askWaiting: '답이 필요합니다: {prompt}',
  askAnswered: '답을 받았습니다',
  askClosed: '답하기 전에 끝났습니다.',
  askNotSent: '답을 보내지 못했습니다. 다시 골라 주세요.',
  askWrite: '직접 적기',
  askDetail: '내용 보기',
  conversations: '대화',
  newConversation: '새 대화',
  findConversation: '제목으로 찾기',
  noConversations: '아직 대화가 없습니다. 첫 질문을 해 보세요.',
  noConversationMatches: '«{search}» 가 제목에 든 대화가 없습니다.',
  listFailed: '대화 목록을 읽지 못했습니다.',
  readAgain: '다시 읽기',
  listMoreFailed: '지난 대화를 더 읽지 못했습니다.',
  renameFailed: '바꾼 이름을 저장하지 못했습니다.',
  removeFailed: '대화를 지우지 못했습니다.',
  loadingConversations: '대화 목록을 읽는 중',
  conversationMenu: '«{title}» 메뉴',
  rename: '이름 바꾸기',
  delete: '지우기',
  save: '저장',
  cancel: '취소',
  conversationTitle: '대화 제목',
  removeQuestion: '이 대화를 지울까요? 되돌릴 수 없습니다.',
  answeringNow: '답하는 중',
  dayToday: '오늘',
  dayYesterday: '어제',
  dayWeek: '지난 7일',
  dayMonth: '지난 30일',
  dayOlder: '더 오래전',
  greeting: '무엇이 궁금하세요?',
  closeList: '목록 닫기',
  diagram: '도식',
  blockNotDrawn: '그리지 못해 받은 내용을 그대로 보입니다.',
  putInMessage: '입력창에 넣기',
  formGoesToMessage: '보내기 전에 거기서 확인할 수 있습니다.',
  yes: '예',
  no: '아니요',
});
