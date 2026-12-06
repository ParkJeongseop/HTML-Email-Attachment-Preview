# Privacy Policy · 개인정보 처리방침

*HTML Email Attachment Preview browser extension.*

[English](#english) · [한국어](#한국어)

---

## English

**HTML Email Attachment Preview does not collect, transmit, or share any personal data.** Everything the extension does happens locally in your browser.

### What data is stored

The extension stores only two things, and only inside your browser:

1. **Trusted-senders allowlist** — a list of email addresses you explicitly marked as trusted via the "Always trust this sender" banner. Stored in `chrome.storage.sync`, which Chrome synchronizes across your own signed-in browsers. This data never reaches any server operated by the extension developer.
2. **Auto-allow preference** — a single boolean (on/off) for the popup toggle. Same storage as above.

You can remove either at any time from the extension popup.

### What data is NOT collected

- No email bodies, no email metadata, no recipient information.
- No HTML attachment contents.
- No browsing history, no page contents.
- No analytics, no telemetry, no tracking pixels, no third-party SDKs.
- No remote server operated by the extension.

### Network activity

Apart from the favicon lookup described below, the extension performs network requests only for attachment downloads that the user's mail service (Gmail, Naver Mail, Daum Mail, Kakao Mail) already exposes to the signed-in session. These requests go from the user's browser to the mail service using the user's own authentication cookies — the extension does not proxy, log, or forward them.

When you open the popup, it loads a favicon for each trusted sender from Google's favicon service (`www.google.com/s2/favicons`). Only the sender's domain (e.g. `example.com`) is included in that request — never the full email address.

Rendered attachments are shown inside a sandboxed extension page at an opaque origin. The extension does not send the rendered HTML anywhere.

### Permissions justification

- `storage` — save the trusted-senders allowlist and the auto-allow preference.
- Host permissions (`mail.google.com`, `mail.naver.com`, `mail.daum.net`, `mail.kakao.com`, and their attachment-download subdomains) — detect HTML attachments in the mail UI and fetch the attachment payload for rendering.

### Data deletion

- Remove individual trusted senders via the popup.
- Uninstall the extension to remove all stored data.

### Contact

- Developer: Jeongseop Park
- Email: parkjeongseop@parkjeongseop.com

---

## 한국어

**HTML 이메일 첨부 미리보기 확장 프로그램은 어떠한 개인정보도 수집·전송·공유하지 않습니다.** 확장 프로그램의 모든 동작은 사용자의 브라우저 안에서만 이루어집니다.

### 저장하는 데이터

이 확장 프로그램은 다음 두 가지만 사용자의 브라우저 안에 저장합니다:

1. **신뢰 발신자 목록** — 사용자가 배너에서 "이 발신자 항상 허용"을 선택해 직접 등록한 이메일 주소 목록. `chrome.storage.sync`에 저장되며, Chrome이 사용자 본인의 로그인된 브라우저 간에 동기화합니다. 이 데이터는 확장 개발자가 운영하는 어떤 서버에도 전송되지 않습니다.
2. **자동 허용 설정값** — 팝업 토글의 on/off boolean 값. 위와 동일하게 저장됩니다.

두 항목 모두 확장 프로그램 팝업에서 언제든 삭제할 수 있습니다.

### 수집하지 않는 데이터

- 이메일 본문, 이메일 메타데이터, 수신자 정보를 수집하지 않습니다.
- HTML 첨부파일의 내용을 수집하지 않습니다.
- 브라우징 기록, 페이지 내용을 수집하지 않습니다.
- 분석 도구, 텔레메트리, 추적 픽셀, 제3자 SDK를 사용하지 않습니다.
- 확장 프로그램이 운영하는 원격 서버가 존재하지 않습니다.

### 네트워크 활동

아래의 파비콘 조회를 제외하면, 확장 프로그램은 사용자가 이미 로그인한 메일 서비스(Gmail · 네이버메일 · 다음메일 · 카카오메일)가 제공하는 첨부 다운로드 API를 통해서만 네트워크 요청을 수행합니다. 이 요청은 사용자의 브라우저에서 사용자 본인의 인증 쿠키를 사용해 해당 메일 서비스로 직접 이루어지며, 확장 프로그램이 이를 프록시하거나 로그하거나 전달하지 않습니다.

팝업을 열면 신뢰 발신자별 파비콘을 Google 파비콘 서비스(`www.google.com/s2/favicons`)에서 불러옵니다. 이 요청에는 발신자의 도메인(예: `example.com`)만 포함되며, 전체 이메일 주소는 전송되지 않습니다.

렌더링된 첨부 내용은 opaque origin의 샌드박스 확장 페이지 안에서만 표시되며, 확장 프로그램은 렌더링된 HTML을 어디에도 전송하지 않습니다.

### 권한 사용 이유

- `storage` — 신뢰 발신자 목록과 자동 허용 설정값 저장.
- 호스트 권한 (`mail.google.com`, `mail.naver.com`, `mail.daum.net`, `mail.kakao.com` 및 각 서비스의 첨부 다운로드 서브도메인) — 메일 화면에서 HTML 첨부를 감지하고 첨부 데이터를 가져와 렌더링.

### 데이터 삭제

- 개별 신뢰 발신자는 팝업에서 삭제할 수 있습니다.
- 확장 프로그램을 삭제하면 저장된 모든 데이터가 함께 제거됩니다.

### 연락처

- 개발자: 박정섭 (Jeongseop Park)
- 이메일: parkjeongseop@parkjeongseop.com
