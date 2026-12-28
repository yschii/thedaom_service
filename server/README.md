# 접속 기록 · 체크 서버 설정 (Cloudflare)

1. https://dash.cloudflare.com 에서 계정을 만들고 로그인합니다.
2. D1 데이터베이스를 만듭니다. 이름 예: `thedaom`. 표는 Worker가 알아서 만듭니다.
3. Worker를 만들고(Hello World 시작) 배포한 뒤, 코드 편집 화면에 `worker.js` 내용을 그대로 붙여 넣고 다시 배포합니다.
4. Worker 설정의 Bindings에서 D1 데이터베이스를 추가합니다. 변수 이름은 `DB`.
5. Worker 설정의 Variables and Secrets에 Secret 두 개를 추가합니다.
   - `SITE_PASSWORD`: 달력 비밀번호와 같은 값
   - `ADMIN_PASSWORD`: 접속 기록을 볼 때 쓰는 별도 값 (14자 이상 권장)
6. Worker 주소(`https://....workers.dev`)를 `index.html`의 `const API=''` 에 넣고 main에 올립니다.

- 접속 기록(이름, IP, 브라우저, 시각)은 90일 뒤 다음 접속 때 지워집니다.
- 이름은 접속자가 직접 적는 값이라 본인 확인이 되지 않습니다. 체크 수는 이름별로 한 번씩 셉니다.
- 달력 비밀번호를 바꾸면 `SITE_PASSWORD`도 같이 바꿔야 합니다.
