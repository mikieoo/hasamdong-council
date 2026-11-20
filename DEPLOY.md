# 배포 절차 (Lightsail + Docker Compose)

구성: `caddy`(80/443, 자동 HTTPS) → `web`(Next.js) / `api`(NestJS, `/api/*`) → `postgres`.
DB 포트는 외부에 열지 않는다. 마이그레이션은 `migrate` 서비스가 `api` 시작 전에 1회 실행한다.

> 이 문서의 절차는 로컬에서 Docker 데몬 없이 문법만 점검한 상태다. **서버에서 첫 빌드 시 오류가 날 수 있으니 12/11 전에 반드시 한 번 배포해 본다.**

## 0. 사전 준비
- Lightsail 인스턴스(서울, Ubuntu 24.04, 2GB). 방화벽은 22, 80, 443만 연다.
- 도메인 A 레코드를 서버 고정 IP로 지정한다(HTTPS 인증서 발급에 필요).
- 서버에 Docker와 compose 플러그인을 설치한다: `curl -fsSL https://get.docker.com | sh`
- 2GB 메모리에서 빌드가 부족하면 스왑 2GB를 추가한다.

## 1. 코드 올리기
```bash
# 로컬에서 (node_modules, .env, 명부 파일은 제외)
rsync -az --exclude node_modules --exclude .next --exclude dist --exclude '.env*' \
  --exclude '*.csv' --exclude '*.xlsx' --exclude '*.pdf' ./ ubuntu@<서버>:~/council/
```

## 2. 환경 변수
```bash
cd ~/council
cp .env.example .env
nano .env   # SITE_ADDRESS, POSTGRES_PASSWORD, SESSION_SECRET, SOLAPI_* 입력
chmod 600 .env
```
- `SESSION_SECRET`: `openssl rand -hex 32` 결과를 사용한다. 바꾸면 발급된 세션이 모두 무효가 된다.
- `SOLAPI_SENDER`: 솔라피에 승인된 발신번호(숫자만). 세 값 중 하나라도 비면 SMS가 발송되지 않고 서버 로그에만 찍힌다.

## 3. 기동
```bash
docker compose up -d --build
docker compose ps
docker compose logs -f migrate api   # migrate 가 Exited (0) 이어야 api 가 뜬다
```
확인: `https://<도메인>/` (화면), `https://<도메인>/api/election` (JSON).

## 4. 초기 데이터
- 선거 일정(`Election`)과 관리자(`Admin`)는 **시드 스크립트가 개발용 가짜 명부까지 만들기 때문에 운영 서버에서 그대로 실행하지 않는다.**
- 운영에서는 아래처럼 필요한 행만 직접 넣는다(관리자 비밀번호 해시는 로컬에서 `argon2`로 생성).
```bash
docker compose exec postgres psql -U council -d council
-- Election: 후보 등록·투표 시작/종료 시각(UTC 로 저장됨. KST 에서 9시간을 뺀 값)
-- Admin: username, passwordHash
```
- 유권자 명부는 관리자 화면 `/admin/roster`에서 CSV로 올린다(미리보기 → 확정).

## 5. 백업
```bash
mkdir -p ~/backups
docker compose exec -T postgres pg_dump -U council council | gzip > ~/backups/council-$(date +%F-%H%M).sql.gz
```
- 매일 1회 cron 등록, 투표 시작 직전(12/15 08:00 전)과 마감 직후(12/16 16:00 후)에는 수동 실행한다.
- 백업 파일에는 휴대폰 번호가 들어 있다. 서버 밖으로 옮길 때는 암호화하고, 선거 종료 후 파기 일정에 포함한다.

복원: `gunzip -c <파일> | docker compose exec -T postgres psql -U council council`

## 6. 업데이트 배포
```bash
rsync ... (1번과 동일)
docker compose up -d --build   # 변경된 서비스만 다시 빌드, migrate 자동 실행
```

## 7. 운영 점검 체크리스트
- `docker compose ps` 에서 모든 서비스 `running`, `migrate` 는 `Exited (0)`.
- `docker compose logs --tail 100 api` 에 SMS 발송 오류(`SMS 발송 실패`)가 없는지.
- 리허설 데이터 삭제 후 본선 전 DB 초기화(후보·투표·OTP 로그 비우기)를 했는지.
- 디스크 여유와 `pgdata` 볼륨 크기 확인.
