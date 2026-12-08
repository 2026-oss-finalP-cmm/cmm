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

기본 실행에서는 게시판과 출석 기록을 IndexedDB에 저장합니다. 게시글과 댓글을 작성하려면 인증된 멤버 세션이 필요합니다.

게시판을 서버에 연결하려면 Vite 환경에 `VITE_BOARD_API_URL`을 설정하세요. 예를 들어 `/api/board`를 설정하면 아래 경로에 해당 접두어가 붙습니다. 브라우저는 세션 쿠키를 함께 전송합니다.

| 요청 | 입력 | 성공 응답 |
| --- | --- | --- |
| `GET /session` | | `{ membership: { memberId, memberName } }` 또는 인증되지 않은 경우 `401` |
| `GET /posts` | | 게시글 배열 |
| `POST /posts` | `{ body }` | 생성된 게시글 |
| `PATCH /posts/:postId` | `{ body }` | 수정된 게시글 |
| `DELETE /posts/:postId` | | `204` |
| `POST /posts/:postId/comments` | `{ body }` | 댓글 목록이 반영된 게시글 |
| `PATCH /posts/:postId/comments/:commentId` | `{ body }` | 댓글 목록이 반영된 게시글 |
| `DELETE /posts/:postId/comments/:commentId` | | 댓글 목록이 반영된 게시글 |

게시글은 `id`, `authorId`, `authorName`, `body`, `createdAt`, `comments`와 수정 시 `updatedAt`을 사용합니다. 댓글은 `id`, `authorId`, `authorName`, `body`, `createdAt`과 수정 시 `updatedAt`을 사용합니다. 타임스탬프 단위는 밀리초입니다. 서버는 세션에서 작성자를 결정하고 수정·삭제 시 게시글과 댓글의 소유권을 검증해야 합니다. 기존 IndexedDB 데이터는 로컬에 남으며 API 모드에서는 서버 데이터를 표시합니다.
