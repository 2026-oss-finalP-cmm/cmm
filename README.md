# 동아리 통합 관리 플랫폼

한동대학교 중앙동아리 정보를 한곳에서 찾아보고, 각 동아리의 회장과 부원이 자기 동아리를 관리하는 웹 서비스입니다.
오픈소스 [Badminton-Club](https://github.com/HaiqaAshfaq/Badminton-Club)(배드민턴 클럽 1개의 회비 관리 앱)을 포크해서, 학교 전체 동아리용 서비스로 확장했습니다.

- 배포 주소: (Vercel 배포 후 입력)
- 팀 저장소: https://github.com/2026-oss-finalP-cmm/cmm
- 원본 저장소: https://github.com/HaiqaAshfaq/Badminton-Club (원작자 Haiqa Ashfaq)

## 원본에서 바꾼 점

| 원본 | 바꾼 뒤 |
| --- | --- |
| 클럽 1개만 관리 | 한동대 중앙동아리 48개, 동아리마다 따로 관리 (`/admin/:clubId`) |
| 데이터가 각자 브라우저(IndexedDB)에만 저장 | 동아리 정보, 활동 소식, 게시판, 일정, 계정은 MockAPI(REST API)에 저장해 모두가 함께 봄 |
| 로그인·권한 없음 | 학번 로그인·회원가입, 회장/부원 권한 구분 |
| 학생용 화면 없음 | 전체 동아리 목록, 동아리 페이지, 내 동아리, 동아리 안내 |
| 영어 화면, 파키스탄 루피(Rs) | 한국어 화면, 원(₩) |

## 주요 기능

**학생 화면** (로그인 없이도 볼 수 있음)
- 전체 동아리 목록: 이름 검색, 7개 분과(공연·전시·종교·체육·학술·봉사·전산) 필터, 모집중만 보기
- 모집 배지: 모집 기간으로 "모집중 D-5", "모집 예정", "모집 마감"을 자동 계산
- 동아리 페이지: 소개, 기본 정보, 활동 소식, 활동 장소, 이번 주 날씨(Open-Meteo API)
- 회원가입·로그인: 학번(숫자 8자리)과 비밀번호
- 동아리 관리(`/my`): 내가 속한 동아리와 새 소식. 소속이 없으면 동아리 안내(`/guide`)로 이동

**관리 창** (동아리 부원 이상)
- 부원과 회장 모두: 대시보드, 멤버 목록, 동아리 일정, 게시판, 동아리 홍보 보기
- 회장만: 학번으로 부원 등록·제명, 동아리 홍보 수정(학생 화면에 반영), 활동 소식 등록·수정·삭제, 출석관리부, 회비제출내역, 벌금관리

## 기술 스택

React 19, Vite 8, React Router 7(HashRouter), Tailwind CSS 4, react-hook-form, date-fns, idb(IndexedDB), lucide-react.
외부 API: MockAPI(데이터 저장), Open-Meteo(날씨, 키 필요 없음).

## 실행 방법

```bash
npm install
npm run dev     # http://localhost:5173
npm run build   # 배포용 빌드
npm run lint    # oxlint 검사
```

## MockAPI 연결

`VITE_API_BASE`가 없으면 샘플 모드로 동작합니다. 이때 데이터는 브라우저 localStorage에 저장되고 첫 화면에 "(현재 샘플 데이터)"가 표시됩니다.

1. mockapi.io에서 프로젝트를 만들고 리소스 2개를 만듭니다. 무료 플랜은 리소스가 2개까지라, 활동 소식·게시판·일정은 `clubs` 안에 배열로 넣습니다.
   - `clubs`: name, category, type, intro, description, place, address, meetingTime, fee, recruitStart, recruitEnd, applyUrl, contact (String), memberCount (Number), posts, board, events (Array)
   - `users`: studentId, name, password, role (String), clubIds (Array), clubRoles (Object)
2. 처음 데이터 넣기: `node scripts/seed-mockapi.mjs <MockAPI 주소>` (동아리 48개, 테스트 계정 5개)
3. 프로젝트 폴더에 `.env.local`을 만들고 `VITE_API_BASE=<MockAPI 주소>`를 넣습니다. Vercel은 Settings > Environment Variables에 같은 이름으로 넣습니다.

MockAPI에는 진짜 인증이 없어서 로그인은 시연용입니다. 실제 비밀번호를 쓰지 마세요.

테스트 계정 (비밀번호 모두 1234)

| 학번 | 이름 | 역할 |
| --- | --- | --- |
| 22300133 | 김학생 | 한방 스윙스 부원 |
| 22500101 | 이신입 | 소속 없음 |
| 22400202 | 정부원 | H-MILAN 부원 |
| 22100001 | 박회장 | 미르 회장 |
| 22200002 | 최회장 | CRA 회장 |

## 데이터 저장 위치

| 데이터 | 저장 위치 |
| --- | --- |
| 동아리 정보, 모집 기간, 활동 소식, 게시판, 일정 | MockAPI `clubs` |
| 계정, 동아리 소속, 역할 | MockAPI `users` |
| 회비, 벌금, 출석 기록, 홍보 사진 | 회장 기기의 IndexedDB |

## 폴더 구조

```
src/
  api/          mockapi.js(MockAPI·샘플 모드), weather.js(Open-Meteo)
  components/   공통 화면 조각 (PlatformLayout, ClubCard, RecruitBadge, Sidebar ...)
  context/      AuthContext(로그인), DataContext(관리 창 데이터), ThemeContext
  data/         한동대 동아리·테스트 계정 샘플 데이터
  db/           IndexedDB
  features/     기능별 코드 (auth, board, schedule, attendance, fines, members, management ...)
  pages/        화면 (Home, ClubDetail, Login, Signup, MyClubs, Guide, Dashboard, ClubNews ...)
scripts/        seed-mockapi.mjs (MockAPI 처음 데이터 넣기)
```

## 역할 분담

| 담당 | 내용 |
| --- | --- |
| A (김승현) | 학생 화면: 전체 동아리 목록·검색·필터, 동아리 페이지, 모집 D-day, 날씨, 로그인·회원가입, 내 동아리, MockAPI 연결 |
| B (kbh00033) | 관리 창: 동아리별 관리·권한, 멤버, 일정, 게시판, 출석, 회비, 벌금, 동아리 홍보 |

## 데이터 출처

- 동아리 이름·분과·소개: 한동대학교 홈페이지 "동아리 소개" (https://www.handong.edu/kor/camplife/stu-organ/club/) 를 요약
- 모임 장소, 모집 기간, 활동 소식은 시연용 샘플 값입니다.

## 다른 서버에 연결하기 (선택)

MockAPI 대신 직접 만든 서버를 쓰려면 아래 환경 변수를 설정합니다. 설정하면 MockAPI보다 이 서버를 먼저 씁니다.

### 게시판 API 연결

기본 실행에서는 관리 데이터를 동아리별 IndexedDB에 저장합니다. 합치기 전에 사용하던 `makki-club-db`는 HAC에서 이어서 사용합니다. 관리 주소는 `/#/admin/:clubId`이며 로그인 계정의 `clubIds`와 동아리별 역할(`clubRoles`)을 사용합니다. 기존 `admin` 계정은 별도 역할 지정이 없으면 첫 소속 동아리의 회장으로 해석합니다. 샘플 모드와 MockAPI는 서버 인증 및 인가를 제공하지 않습니다.

게시판을 서버에 연결하려면 Vite 환경에 `VITE_BOARD_API_URL`을 설정하세요. 예를 들어 `/api/board`를 설정하면 아래 경로에 해당 접두어가 붙습니다. 브라우저는 세션 쿠키를 함께 전송합니다. 아래 경로 앞에 `/clubs/:clubId`가 붙습니다.

| 요청 | 입력 | 성공 응답 |
| --- | --- | --- |
| `GET /posts` | | 게시글 배열 |
| `POST /posts` | `{ body }` | 생성된 게시글 |
| `PATCH /posts/:postId` | `{ body }` | 수정된 게시글 |
| `DELETE /posts/:postId` | | `204` |
| `POST /posts/:postId/comments` | `{ body }` | 댓글 목록이 반영된 게시글 |
| `PATCH /posts/:postId/comments/:commentId` | `{ body }` | 댓글 목록이 반영된 게시글 |
| `DELETE /posts/:postId/comments/:commentId` | | 댓글 목록이 반영된 게시글 |

게시글은 `id`, `authorId`, `authorName`, `body`, `createdAt`, `comments`와 수정 시 `updatedAt`을 사용합니다. 댓글은 `id`, `authorId`, `authorName`, `body`, `createdAt`과 수정 시 `updatedAt`을 사용합니다. 타임스탬프 단위는 밀리초입니다. 서버는 세션에서 작성자(플랫폼 계정 ID)와 대상 동아리에서의 역할을 결정해야 합니다. 일반 부원은 본인 게시글과 댓글만 수정·삭제할 수 있고, 회장은 모든 게시글과 댓글을 삭제할 수 있습니다. 회장도 새 게시글을 작성할 수 있습니다. 기존 게시글은 삭제할 수 있으며 본인 댓글은 작성·수정할 수 있습니다. 기존 IndexedDB 데이터는 로컬에 남으며 API 모드에서는 서버 데이터를 표시합니다.

### 동아리 일정 API 연결

동아리 일정은 기본적으로 IndexedDB의 `clubEvents`에 저장되며 앱 백업에 포함됩니다. 백엔드에서 일정을 관리하려면 Vite 환경에 `VITE_SCHEDULE_API_URL`을 설정하세요. 예를 들어 `/api/schedule`을 설정하면 아래 경로에 해당 접두어가 붙고 브라우저가 세션 쿠키를 함께 전송합니다.

| 요청 | 입력 | 성공 응답 |
| --- | --- | --- |
| `GET /events` | | 일정 배열 |
| `POST /events` | `{ date, title, notes, time, endTime, color, recurrence }` | 생성된 일정 |
| `PATCH /events/:id` | `{ date, title, notes, time, endTime, color, recurrence }` | 수정된 일정 |
| `DELETE /events/:id` | | `204` |

일정 응답은 문자열 `id`, 날짜 `date` (YYYY-MM-DD), 제목 `title`, 내용 `notes`를 사용합니다. 응답의 `authorId`는 작성자의 플랫폼 계정 ID입니다. 서버는 세션으로 동아리 범위를 확인하고, 일정 변경은 작성자 또는 회장에게만 허용해야 합니다. API 모드에서는 서버의 일정 데이터를 표시합니다.

- `time`과 `endTime`은 시작·종료 시간이며 24시간제 `HH:mm` (5분 단위)입니다. 종일 일정은 두 값 모두 빈 문자열입니다. 종료 시간은 생략 가능하며, 지정하면 같은 날 시작 시간보다 늦어야 합니다.
- `color`는 `red`, `yellow`, `sky` 또는 기본 테두리인 빈 문자열입니다.
- `recurrence`는 단일 일정이면 `null`, 매주 반복이면 `{ weekdays, endDate }`입니다. `weekdays`는 일요일 0부터 토요일 6까지의 정수 배열이며 하나 이상을 갖습니다. 반복은 `date`부터 `endDate`까지 양쪽 날짜를 포함합니다. 수정·삭제 요청은 반복 일정 전체에 적용됩니다.
- 이전에 저장한 일정에 이 필드가 없으면 종일, 기본 테두리, 단일 일정으로 표시됩니다.
