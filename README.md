# 🏸 Badminton Club Management System

## Project Brief

The Badminton Club Management System is a modern web application designed to simplify the administration of badminton clubs. It enables club administrators to manage members, attendance, monthly payments, fines, reports, and financial records from a single dashboard. The project was created to replace manual record-keeping with a faster, more organized, and user-friendly solution.

---

## Live Demo

**Live Website:** https://badminton-club-cyan.vercel.app/

---

## GitHub Repository

https://github.com/HaiqaAshfaq/Badminton-Club

---

## Features

- Member Management
- Attendance Tracking
- Monthly Payments
- Fine Management
- Financial Reports
- Dashboard Analytics
- Responsive Design
- Modern UI
- Error Handling
- Data Validation

---

## Tech Stack

Frontend

- React
- Vite
- JavaScript
- Context API
- CSS

Development Tools

- Git
- GitHub
- Vercel
- VS Code

---

## Folder Structure

src/
├── components/
├── pages/
├── context/
├── db/
├── utils/
├── assets/

public/

package.json

README.md

---

## Installation

Clone the repository

```bash
git clone <repository-url>
```

Go into the project

```bash
cd badminton-club
```

Install dependencies

```bash
npm install
```

Run locally

```bash
npm run dev
```

Open

```
http://localhost:5173
```

---

## Architecture Overview

### Components

Reusable UI components used throughout the application.

### Pages

Contains all application pages including Dashboard, Reports, Attendance, Payments, and Members.

### Context API

Handles global application state.

### Database

Stores application seed data.

### Utilities

Contains helper functions for calculations and formatting.

---

## AI Integration

This project currently does not integrate a live LLM API.

AI tools were used during development to:

- Debug complex React issues
- Improve UI/UX
- Refactor components
- Generate documentation
- Optimize code

Future versions will integrate an LLM to automatically:

- Generate monthly financial summaries
- Suggest payment reminders
- Produce attendance insights
- Create administrative reports

---

## Error Handling

The application handles:

- Invalid user input
- Missing data
- Empty reports
- Invalid payment entries

The interface always provides feedback instead of crashing.

---

## Testing

Testing includes:

- Component rendering
- Navigation
- Payment calculations

Future improvements include:

- Complete Vitest coverage
- End-to-end Cypress testing

---

## Performance

Performance optimizations include:

- Lazy rendering
- Efficient React state management
- Optimized assets
- Responsive layouts

Target Lighthouse Score:

- Performance 90+
- Accessibility 90+
- Best Practices 90+
- SEO 90+

---

## Accessibility

Implemented accessibility features include:

- Semantic HTML
- Keyboard navigation
- Proper headings
- Accessible buttons
- Color contrast improvements

---

## Deployment

Hosted on Vercel.

Deployment process:

1. Push to GitHub
2. Automatic Vercel deployment
3. Verify build
4. Test production site

Rollback strategy:

Redeploy any previous successful deployment from Vercel.

---

## Known Limitations

- No backend database
- Local storage only
- No authentication
- No notifications

---

## Future Improvements

- Firebase backend
- Authentication
- AI-generated reports
- Email notifications
- SMS reminders
- Mobile application
- Payment gateway integration

---

## Reflection

The most challenging part of this project was designing a dashboard that remained simple while handling multiple club management features. Managing state across different modules and ensuring a responsive user experience required several iterations.

Working on this project improved my React development skills, debugging abilities, and understanding of production-ready frontend development. If rebuilding the project, I would start with a backend API and automated testing from the beginning to improve scalability and maintainability.

---

## Author

Haiqa Ashfaq

Frontend Developer

FAST NUCES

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
