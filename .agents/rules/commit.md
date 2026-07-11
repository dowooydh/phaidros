---
description: 한국어 Conventional Commits 규칙
---

# 커밋 메시지 규칙

형식은 `<타입>(<범위>): <설명>`을 사용한다.

## 타입

| 타입 | 의미 |
|------|------|
| `feat` | 새 기능 |
| `fix` | 버그 수정 |
| `refactor` | 동작 변화 없는 구조 개선 |
| `style` | 포맷팅·표현 변경 |
| `docs` | 문서 |
| `chore` | 빌드·설정 |
| `deploy` | 배포 |
| `test` | 테스트 |

주요 범위: `auth`, `onboarding`, `attendance`, `calendar`, `homework`, `log`(수업·상담일지), `notice`, `notification`, `admin`, `payment`(2단계), `db`, `pwa`, `ui`, `ci`.

본문에는 비개발자가 이해할 수 있도록 무엇이 달라졌고 왜 필요한지 한국어로 1~3줄 적는다. secrets나 실제 인증정보를 메시지에 넣지 않는다.

AI 보조 트레일러는 강제하지 않는다. 사용할 경우 실제 작업 도구와 일치하게 작성하고 다른 제공자 이름을 고정 표기하지 않는다.
