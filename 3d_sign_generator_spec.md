# 3D 간판 자동 생성 프로그램 - 완전 기획서

## 📋 프로젝트 개요

### 프로젝트명
**3D Sign Generator** (3D 간판 생성기)

### 목적
일러스트로 만든 테두리 패스(SVG/PDF)를 업로드하면 자동으로 3D 프린팅 가능한 간판 모델(STL)을 생성하는 웹 애플리케이션

### 사용자
3D 프린터로 LED 간판을 제작하는 사람 (3D 모델링 지식 불필요)

### 개발 환경
- **초기**: 로컬 개발 (개인 컴퓨터에서만 실행)
- **추후**: 웹 호스팅 (다른 사람도 접속 가능)

---

## 🏗️ 제품 사양

### 간판 구조

```
[측면 단면도]

전면(열림) ← 아크릴 부착
    ↓
┌─────────────┐  ← 0~1mm: 본딩턱 (안쪽 1mm 돌출)
├─────────────┤  
│             │  ← 1~높이mm: 메인 벽
│             │
└──────●──────┘  ← 높이mm: 뒷면(막힘) + 중앙 구멍
```

### 고정 값

| 항목 | 값 | 설명 |
|------|-----|------|
| 벽 두께 (기본) | 1.2mm | 0.4mm 노즐 기준 3회 패스 |
| 본딩턱 높이 | 1mm | 아크릴 접착용 |
| 본딩턱 돌출 | 안쪽 1mm | 전면에서 안 보이게 |
| 색상 | 검정 (#000000) | STL은 색상 없음 (참고용) |

### 사용자 조절 가능 값

| 항목 | 범위 | 기본값 | 단위 |
|------|------|--------|------|
| 전체 크기 | 40~100 | 70 | mm |
| 간판 높이 | 20~40 | 30 | mm |
| 벽 두께 | 0.8~2.0 | 1.2 | mm |
| 뒷면 구멍 타입 | 3가지 | 원형 | - |

### 뒷면 구멍 옵션

1. **정사각형**: 30mm × 30mm
2. **원형**: 직경 30mm (⌀30)
3. **직사각형**: 40mm × 20mm (가로형)

**위치**: 전체 디자인의 정중앙

---

## 🛠️ 기술 스택

### 프론트엔드
- **React**: UI 프레임워크
- **Vite**: 빌드 도구 (webpack보다 빠름)

### 3D 관련
- **Three.js**: 3D 렌더링 엔진
- **three-stdlib**: STL Exporter
- **@react-three/fiber**: React에서 Three.js 쉽게 사용
- **@react-three/drei**: Three.js 헬퍼 컴포넌트

### 패스 처리
- **Paper.js**: SVG 패스 읽기 및 분석
- **js-clipper**: 패스 offset 계산 (본딩턱용)
- **pdfjs-dist**: PDF 지원 (선택사항)

### Boolean 연산
- **three-bvh-csg**: 3D 구멍 뚫기

---

## 🎨 UI 레이아웃

### 전체 구조

```
┌─────────────────────────────────────────────────────┐
│  🎯 3D 간판 생성기         [?도움말] [📥 STL 다운로드] │ ← 상단바 (60px)
├──────────┬──────────────────────────────────────────┤
│          │                                          │
│  ⚙️ 설정  │                                          │
│          │           [3D 미리보기 영역]              │
│  파일     │                                          │
│  업로드   │      (마우스로 회전/확대 가능)            │
│          │                                          │
│  크기     │                                          │
│  슬라이더 │                                          │
│          │                                          │
│  높이     │                                          │
│  슬라이더 │                                          │
│          │                                          │
│  두께     │                                          │
│  슬라이더 │                                          │
│          │                                          │
│  구멍타입 │                                          │
│  선택     │                                          │
│          │                                          │
│ [초기화]  │         크기: 70×35mm | 높이: 30mm       │
│          │                                          │
│ 280px    │              나머지 공간                  │
└──────────┴──────────────────────────────────────────┘
```

### 상단바 (Header)
- **높이**: 60px
- **배경**: 어두운 회색 (#2c3e50)
- **요소**:
  - 좌측: 로고 + 타이틀
  - 우측: 도움말 버튼 + **STL 다운로드 버튼** (파란색)

### 좌측 사이드바 (Sidebar)
- **너비**: 280px (고정)
- **배경**: 밝은 회색 (#f8f9fa)
- **섹션**:
  1. 파일 업로드 (드래그앤드롭)
  2. 크기 조절 슬라이더 (40~100mm)
  3. 간판 높이 슬라이더 (20~40mm)
  4. 벽 두께 슬라이더 (0.8~2.0mm)
  5. 뒷면 구멍 타입 (3개 아이콘 버튼)
  6. 초기화 버튼

### 메인 영역 (Main Area)
- **너비**: calc(100vw - 280px)
- **요소**:
  - Three.js Canvas (전체 공간)
  - 하단 정보 바 (반투명 오버레이)
  - 로딩 스피너
  - 에러 메시지

---

## 💻 폴더 구조

```
3d-sign-generator/
├── package.json
├── vite.config.js
├── index.html
├── README.md
├── .gitignore
│
├── public/
│   └── examples/              # 예시 SVG 파일들
│       ├── sample1.svg
│       └── sample2.svg
│
└── src/
    ├── main.jsx               # 진입점
    ├── App.jsx                # 메인 앱
    ├── App.css                # 전역 스타일
    │
    ├── components/            # React 컴포넌트
    │   ├── Header.jsx             # 상단바
    │   ├── Sidebar.jsx            # 좌측 사이드바
    │   ├── FileUploader.jsx       # 파일 업로드
    │   ├── SizeControl.jsx        # 크기 슬라이더
    │   ├── HeightControl.jsx      # 높이 슬라이더
    │   ├── ThicknessControl.jsx   # 두께 슬라이더
    │   ├── HoleTypeSelector.jsx   # 구멍 타입 선택
    │   ├── ResetButton.jsx        # 초기화 버튼
    │   ├── Viewer3D.jsx           # Three.js 렌더러
    │   ├── LoadingSpinner.jsx     # 로딩 표시
    │   ├── ErrorMessage.jsx       # 에러 표시
    │   ├── InfoBar.jsx            # 정보 바
    │   ├── DownloadButton.jsx     # STL 다운로드
    │   └── HelpModal.jsx          # 도움말 모달
    │
    ├── utils/                 # 핵심 로직
    │   ├── svgParser.js           # SVG → 좌표 추출
    │   ├── pathProcessor.js       # 패스 분석, 크기 조절
    │   ├── modelGenerator.js      # 3D 모델 생성
    │   └── stlExporter.js         # STL 변환
    │
    ├── hooks/                 # React 커스텀 훅
    │   └── useModelGenerator.js
    │
    └── constants/             # 상수
        └── config.js
```

---

## 🔄 작동 원리

### 전체 흐름

```
1. 파일 업로드 (SVG/PDF)
    ↓
2. 패스 추출 & 분석
    ↓
3. 크기/높이/두께 조절
    ↓
4. 3D 모델 생성
    ├─ 본딩턱 생성 (0~1mm)
    ├─ 메인 벽 생성 (1~높이mm)
    ├─ 뒷면 생성 (높이mm)
    └─ 구멍 뚫기 (Boolean 연산)
    ↓
5. 미리보기 표시
    ↓
6. STL 다운로드
```

### STEP 1: 파일 업로드

**입력**: SVG 또는 PDF 파일

**처리**:
```javascript
파일 선택 or 드래그앤드롭
→ 파일 형식 확인 (.svg, .pdf)
→ 파일 읽기
→ 성공: STEP 2로
→ 실패: 에러 메시지
```

**에러 처리**:
- JPG/PNG → "SVG 또는 PDF만 업로드 가능합니다"
- 손상된 파일 → "파일을 읽을 수 없습니다"

### STEP 2: 패스 추출 & 분석

**처리**:
```javascript
SVG/PDF 파일
    ↓
Paper.js로 로드
    ↓
패스 데이터 추출
    ↓
좌표 배열로 변환
    ↓
바운딩 박스 계산 (가로×세로)
    ↓
중심점 계산 (구멍 위치)
```

**바운딩 박스**: 디자인을 딱 맞게 감싸는 최소 사각형

**중심점 계산**:
```javascript
중심X = (최소X + 최대X) / 2
중심Y = (최소Y + 최대Y) / 2
```

**에러 처리**:
- 패스 없음 → "유효한 패스를 찾을 수 없습니다"
- 너무 복잡 (>10,000 포인트) → "패스를 단순화해주세요"

### STEP 3: 크기/높이/두께 조절

**크기 조절 (40~100mm)**:
```javascript
// 원본 비율 유지
원본비율 = 원본가로 / 원본세로
스케일 = 목표크기 / max(원본가로, 원본세로)
새가로 = 원본가로 × 스케일
새세로 = 원본세로 × 스케일
```

**에러 처리**:
- 너무 작음 (<40mm) → "최소 40mm로 확대됩니다"
- 너무 큼 (>100mm) → "100mm로 축소됩니다"
- 극단 비율 (1:10) → "비율이 극단적입니다" (경고)

### STEP 4: 3D 모델 생성

#### 4-1. 본딩턱 생성 (0~1mm)

**목적**: 아크릴 본드 접착용 턱

**방법**:
```javascript
// 1. 원본 패스를 안쪽으로 1mm offset
축소Path = clipper.offset(원본Path, -1)

// 2. 두 패스로 ExtrudeGeometry 생성
입구 = extrude(원본Path, 1mm)    // 0~1mm
턱 = extrude(축소Path, 1mm)      // 0~1mm (안쪽)
본체 = extrude(축소Path, 높이-1)  // 1~높이mm

// 3. 합치기
최종 = merge([입구, 턱, 본체])
```

**사용 라이브러리**: `js-clipper` (offset 계산)

#### 4-2. 메인 벽 생성 (1~높이mm)

**방법 A (추천)**:
```javascript
// 외곽선 - 내곽선 = 벽
외곽 = 원본Path
내곽 = offset(원본Path, -벽두께)
벽 = extrude(외곽 - 내곽, 높이-1)
```

#### 4-3. 뒷면 생성 & 구멍 뚫기

**뒷면 생성**:
```javascript
뒷면 = ShapeGeometry(원본Path)
뒷면.position.z = 높이  // 맨 뒤로
```

**구멍 생성 (타입별)**:

1. **정사각형**:
```javascript
구멍 = BoxGeometry(30, 30, 5)
구멍.position.set(중심X, 중심Y, 높이)
```

2. **원형**:
```javascript
구멍 = CylinderGeometry(15, 15, 5)
구멍.rotation.x = Math.PI / 2
구멍.position.set(중심X, 중심Y, 높이)
```

3. **직사각형**:
```javascript
구멍 = BoxGeometry(40, 20, 5)
구멍.position.set(중심X, 중심Y, 높이)
```

**Boolean 연산** (three-bvh-csg):
```javascript
import { SUBTRACTION } from 'three-bvh-csg'

최종뒷면 = SUBTRACTION(뒷면Mesh, 구멍Mesh)
```

#### 4-4. 최종 조립

```javascript
최종모델 = new Group()
최종모델.add(본딩턱)
최종모델.add(메인벽)
최종모델.add(뒷면with구멍)

// 재질 적용
material = new MeshStandardMaterial({
  color: 0x000000,  // 검정
  roughness: 0.5,
  metalness: 0.1
})
```

### STEP 5: 미리보기 표시

**Three.js 씬 구성**:
```javascript
scene = new Scene()
scene.background = new Color(0xf0f0f0)

camera = new PerspectiveCamera(75, aspect, 0.1, 1000)
camera.position.set(150, 100, 150)

renderer = new WebGLRenderer({ antialias: true })

controls = new OrbitControls(camera, renderer.domElement)

// 조명
ambientLight = new AmbientLight(0xffffff, 0.5)
directionalLight = new DirectionalLight(0xffffff, 0.8)
```

### STEP 6: STL 다운로드

**변환**:
```javascript
import { STLExporter } from 'three-stdlib'

exporter = new STLExporter()
stlData = exporter.parse(mesh, { binary: true })

blob = new Blob([stlData], { type: 'application/octet-stream' })
url = URL.createObjectURL(blob)

// 다운로드
link = document.createElement('a')
link.href = url
link.download = `sign_${크기}mm_${높이}mm_${날짜}.stl`
link.click()
```

---

## 🎯 개발 단계

### Phase 1: 기본 기능 (MVP) - 1~2주

**목표**: 파일 넣으면 단순한 3D 모델 나옴

**작업**:
1. ✅ Vite + React 프로젝트 생성
2. ✅ UI 레이아웃 (상단바 + 사이드바 + 메인)
3. ✅ 파일 업로드 UI
4. ✅ SVG 패스 읽기 (Paper.js)
5. ✅ 단순 Extrude (구멍/턱 없이)
6. ✅ Three.js 미리보기
7. ✅ STL 다운로드

**완성 기준**: SVG → 검은색 3D 박스 → STL 다운로드

### Phase 2: 핵심 기능 - 2~3주

**목표**: 본딩턱, 뒷면 구멍 추가

**작업**:
1. ✅ 본딩턱 생성 (js-clipper offset)
2. ✅ 뒷면 평면 생성
3. ✅ three-bvh-csg로 구멍 뚫기
4. ✅ 3가지 구멍 타입 구현
5. ✅ 중심점 자동 계산

**완성 기준**: 실제 사용 가능한 간판 모델

### Phase 3: 사용자 조절 - 1주

**목표**: 슬라이더로 값 조정

**작업**:
1. ✅ 크기 슬라이더 (40~100mm)
2. ✅ 높이 슬라이더 (20~40mm)
3. ✅ 두께 슬라이더 (0.8~2.0mm)
4. ✅ 구멍 타입 라디오 버튼
5. ✅ 실시간 미리보기 업데이트 (debounce)

**완성 기준**: 슬라이더 움직이면 즉시 반영

### Phase 4: 에러 처리 & 개선 - 1주

**목표**: 사용자 실수 방지

**작업**:
1. ✅ 모든 에러 케이스 메시지
2. ✅ 로딩 표시 (스피너)
3. ✅ 파일 검증 로직
4. ✅ 사이즈 자동 조정
5. ✅ 도움말 툴팁

**완성 기준**: 어떤 파일도 적절한 피드백

### Phase 5: 최적화 & 테스트 - 1주

**목표**: 안정성 확보

**작업**:
1. ✅ 성능 테스트
2. ✅ 다양한 SVG 파일 테스트
3. ✅ 실제 3D 프린팅 테스트
4. ✅ 버그 수정
5. ✅ 코드 정리

**완성 기준**: 실제 프린팅 가능한 STL

### Phase 6: 웹 호스팅 - 1주

**목표**: 배포

**작업**:
1. ✅ Vercel/Netlify 배포
2. ✅ 도메인 연결 (선택)
3. ✅ 사용 가이드
4. ✅ 예시 파일

**완성 기준**: URL 공유하면 접속 가능

---

## 📦 필요한 라이브러리

### package.json

```json
{
  "name": "3d-sign-generator",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "three": "^0.160.0",
    "three-stdlib": "^2.28.0",
    "@react-three/fiber": "^8.15.0",
    "@react-three/drei": "^9.92.0",
    "paper": "^0.12.17",
    "three-bvh-csg": "^0.0.16",
    "js-clipper": "^1.0.1",
    "pdfjs-dist": "^3.11.174"
  },
  "devDependencies": {
    "vite": "^5.0.0",
    "@vitejs/plugin-react": "^4.2.0"
  }
}
```

---

## ⚠️ 에러 처리

### 파일 업로드 단계

| 에러 상황 | 메시지 | 해결 |
|-----------|--------|------|
| JPG/PNG 업로드 | ⚠️ SVG 또는 PDF만 가능 | SVG로 내보내기 |
| 빈 파일 | ❌ 파일을 읽을 수 없음 | 재저장 후 재시도 |
| 패스 없음 | ❌ 유효한 패스 없음 | Outline 생성 |

### 패스 분석 단계

| 에러 상황 | 메시지 | 해결 |
|-----------|--------|------|
| 너무 작음 (<40mm) | ⚠️ 40mm로 확대됨 | 자동 처리 |
| 너무 큼 (>100mm) | ℹ️ 100mm로 축소됨 | 자동 처리 |
| 극단 비율 (1:10) | ⚠️ 비율 극단적 | 경고만 |
| 패스 복잡 (>10k) | ❌ 단순화 필요 | Simplify |

### 3D 생성 단계

| 에러 상황 | 메시지 | 해결 |
|-----------|--------|------|
| 구멍이 벽 밖 | ❌ 구멍이 너무 큼 | 크기 조정 |
| Boolean 실패 | ❌ 생성 오류 | 패스 단순화 |
| 메모리 부족 | ❌ 파일 너무 복잡 | 패스 단순화 |

---

## 🎨 컬러 팔레트

```css
/* 메인 */
--primary: #3498db;
--primary-hover: #2980b9;

/* 배경 */
--bg-dark: #2c3e50;
--bg-sidebar: #f8f9fa;
--bg-main: linear-gradient(to bottom, #e0e0e0, #ffffff);

/* 텍스트 */
--text-primary: #2c3e50;
--text-secondary: #7f8c8d;
--text-white: #ffffff;

/* 상태 */
--success: #27ae60;
--warning: #f39c12;
--error: #e74c3c;

/* 3D */
--model-color: #000000;
--grid-color: #cccccc;
```

---

## 🔧 핵심 기술 난이도

### 🟢 쉬운 부분 (1~3일)
- React UI 구성
- 파일 업로드
- 슬라이더
- Three.js 기본 렌더링
- STL 다운로드

### 🟡 중간 난이도 (3~7일)
- SVG → Three.js Shape 변환
- 크기 조절 로직
- 중심점 계산
- STL 최적화

### 🔴 어려운 부분 (7~14일)
- **본딩턱 생성**: js-clipper offset
- **구멍 뚫기**: three-bvh-csg Boolean
- **벽 두께**: 패스 offset
- **복잡한 패스 처리**

---

## 💡 개발 시작 명령어

```bash
# 1. 프로젝트 생성
npm create vite@latest 3d-sign-generator -- --template react

# 2. 폴더 이동
cd 3d-sign-generator

# 3. 기본 라이브러리 설치
npm install

# 4. 추가 라이브러리 설치
npm install three three-stdlib @react-three/fiber @react-three/drei
npm install paper three-bvh-csg js-clipper

# 5. 개발 서버 실행
npm run dev
```

---

## 📝 상태 관리

### 전역 상태

```javascript
const AppState = {
  // 파일
  file: null,
  fileName: "",
  
  // 설정
  size: 70,              // mm
  height: 30,            // mm
  thickness: 1.2,        // mm
  holeType: "circle",    // square, circle, rectangle
  
  // 3D 모델
  model: null,           // Three.js Mesh
  isGenerating: false,   // 생성 중
  error: null,           // 에러 메시지
  
  // 정보
  dimensions: {
    width: 0,
    height: 0
  }
}
```

---

## ✅ 테스트 체크리스트

### Phase 1
- [ ] SVG 업로드 → 콘솔 출력
- [ ] 검은색 박스 3D 표시
- [ ] 마우스 회전/확대
- [ ] STL 다운로드 → 파일 생성

### Phase 2
- [ ] 본딩턱 확인 (1mm 안쪽 돌출)
- [ ] 뒷면 구멍 확인 (중앙)
- [ ] 3가지 구멍 타입 작동
- [ ] 슬라이서에서 확인

### Phase 3
- [ ] 크기 슬라이더 작동
- [ ] 높이 슬라이더 작동
- [ ] 두께 슬라이더 작동
- [ ] 실시간 업데이트

### Phase 4
- [ ] 에러 메시지 표시
- [ ] 자동 크기 조정
- [ ] 경고 메시지

### Phase 5
- [ ] 10개 파일 테스트
- [ ] 실제 프린팅 테스트
- [ ] 다른 브라우저 테스트

---

## 🚀 Claude Code 사용법

### 프로젝트 시작

```bash
# 1. 폴더 생성
mkdir 3d-sign-generator
cd 3d-sign-generator

# 2. Claude Code 실행
claude code
```

### 첫 번째 명령

```
이 마크다운 문서의 내용대로 3D 간판 자동 생성 웹 애플리케이션을 개발해주세요.

먼저 Phase 1 (MVP)부터 시작합니다:
1. Vite + React 프로젝트 생성
2. 기본 UI 레이아웃 구현
3. 파일 업로드 UI
4. Three.js 기본 설정
5. 슬라이더 컴포넌트들

프로젝트를 생성하고 Phase 1을 완성해주세요.
```

### Phase별 진행

Phase 1 완료 후:
```
Phase 1이 완료되었습니다. 이제 Phase 2를 진행해주세요.
```

---

## 📌 중요 참고 사항

### 일러스트 파일 준비 (사용자용)

1. **일러스트에서 작업**:
   - Object → Expand Appearance
   - Object → Compound Path → Release (복합 패스 해제)
   - Pathfinder로 Unite (합