# 접속 기록 · 체크 서버 설정 (Supabase)

1. SQL Editor에 `schema.sql` 내용을 붙여 넣고 실행합니다.
2. Edge Functions에서 새 함수를 편집기로 만듭니다. 이름은 `dalryeok`. 코드를 `dalryeok.js` 내용으로 바꾸고 배포합니다.
3. 그 함수 설정에서 **Verify JWT** (legacy secret 확인)를 끕니다. 비밀번호 확인은 함수가 직접 합니다.
4. Edge Functions의 Secrets에 하나를 추가합니다.
   - `SITE_PASSWORD`: 달력 비밀번호와 같은 값
5. 함수 주소(`https://<프로젝트>.supabase.co/functions/v1/dalryeok`)를 `index.html`의 `const API=''` 에 넣고 main에 올립니다.

- 접속 허용 이름은 Table Editor의 `dal_members` 표에 넣고 지웁니다. 표가 비어 있으면 누구나 접속합니다.
- 서버에 연결되지 않으면 이름을 확인할 수 없어 달력이 열리지 않습니다.
- 이름 확인은 화면에서 막는 방식입니다. 비밀번호를 아는 사람은 `enc.js`를 직접 풀 수 있습니다.
- 접속 기록은 달력 화면에 보이지 않습니다. Table Editor의 `dal_visits` 표에서 봅니다.
- 접속 기록(이름, IP, 브라우저, 시각)은 90일 뒤 다음 접속 때 지워집니다.
- IP는 `x-forwarded-for` 값이라 참고용입니다. 이름도 본인 확인이 되지 않습니다.
- 달력 비밀번호를 바꾸면 `SITE_PASSWORD`도 같이 바꿔야 합니다.
- 무료 프로젝트는 일주일 동안 사용이 거의 없으면 일시 중지됩니다.
