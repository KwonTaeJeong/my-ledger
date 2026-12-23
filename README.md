# My Ledger (시놀로지 DS220+ 자가 호스팅 가계부)

**ASP.NET Core (.NET 10 LTS) + EF Core (SQLite) + React 19 (TypeScript / Tailwind CSS / TanStack Query / PWA)** 기반의 단일 Docker 컨테이너 가계부 프로젝트입니다.

## 아키텍처 개요

- **Backend (`server/MyLedger.Api`)**: Minimal APIs, EF Core + SQLite (WAL 모드), JWT Bearer 인증, OpenAPI + Scalar API 문서
- **Frontend (`client/`)**: React + TypeScript + Vite + Tailwind CSS v4 + TanStack Query + PWA (`vite-plugin-pwa`)
- **배포 (`Dockerfile`, `docker-compose.yml`)**: Node 빌드 결과물(`client/dist`)을 .NET `wwwroot`로 포함해 **단일 컨테이너**로 배포 (시놀로지 DS220+ 최적화)
- **CI/CD (`.github/workflows/ci-cd.yml`)**: `main` 브랜치 푸시 시 자동 빌드·검증 후 **GHCR(`ghcr.io`)**로 `linux/amd64` 이미지 자동 푸시

---

## 로컬 개발 실행 방법

터미널 2개를 열어 각각 백엔드와 프론트엔드를 실행합니다.

### 1) 백엔드 실행 (.NET)
```powershell
cd server\MyLedger.Api
dotnet watch run
```
- API 서버: `http://localhost:5050`
- Scalar API 문서(개발 모드): `http://localhost:5050/scalar/v1`
- OpenAPI JSON: `http://localhost:5050/openapi/v1.json`

### 2) 프론트엔드 실행 (React + Vite)
```powershell
cd client
npm install
npm run dev
```
- 웹 앱: `http://localhost:5173` (`/api` 요청은 자동으로 `http://localhost:5050`으로 프록시됩니다.)

### 3) OpenAPI → TypeScript 타입 동기화 (선택)
백엔드 서버가 켜져 있는 상태에서 아래 명령을 실행하면 `src/api/schema.d.ts`가 자동 생성됩니다.
```powershell
cd client
npm run generate-api
```

---

## GitHub 연결 및 자동 빌드 설정

1. GitHub에서 새 리포지토리(예: `my-ledger`, Private 권장)를 생성합니다.
2. 로컬 프로젝트에서 원격 저장소를 연결하고 푸시합니다.
   ```powershell
   git remote add origin https://github.com/<내아이디>/my-ledger.git
   git push -u origin main
   ```
3. 푸시가 완료되면 GitHub 저장소의 **Actions** 탭에서 자동으로 빌드 및 Docker 이미지(`ghcr.io/<내아이디>/my-ledger:latest`) 푸시가 진행됩니다.

---

## 시놀로지 DS220+ 배포 방법 (Container Manager)

1. 시놀로지 **File Station**에서 `/docker/my-ledger/data` 폴더를 생성합니다.
2. GitHub 리포지토리가 Private인 경우, GitHub **Settings → Developer settings → Personal access tokens (classic)**에서 `read:packages` 권한 토큰을 발급해 Container Manager 레지스트리(`ghcr.io`)에 로그인해 둡니다.
3. Container Manager → **프로젝트(Project)** → 생성에서 `docker-compose.yml`과 `.env`(`.env.example` 참고)를 등록합니다.
   - `docker-compose.yml`의 `<GITHUB_USERNAME>`을 본인 아이디(소문자)로 변경
   - `.env`의 `JWT_SECRET_KEY`를 32자 이상 랜덤 문자열로 변경
4. **외부 접속 연결**:
   - **추천 A (Tailscale)**: 시놀로지와 스마트폰에 Tailscale 설치 후 `http://<NAS-Tailscale-IP>:5050` 접속
   - **추천 B (시놀로지 DDNS + 역방향 프록시)**: `제어판 > 로그인 포털 > 고급 > 역방향 프록시`에서 `https://ledger.내도메인.synology.me` → `http://localhost:5050` 연결 (Let's Encrypt HTTPS 적용)
5. 스마트폰 브라우저에서 접속 후 **"홈 화면에 추가"**를 누르면 PWA 앱처럼 바로 사용할 수 있습니다.
6. 가족/본인 계정 가입이 끝나면 `.env`에서 `ALLOW_REGISTRATION=false`로 변경 후 컨테이너를 재시작해 외부 가입을 차단하세요.
