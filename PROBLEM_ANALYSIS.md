# Cloud SVG Clipping Problem - Comprehensive Analysis

## Problem Description
User reports: "생성된 STL 파일의 외곽 패스가 원본 SVG의 외곽 패스와 일치하지 않아 구름이 잘리는 문제"
- The outer path of the generated STL doesn't match the original SVG
- Parts of the cloud are clipped/cut off

## SVG Path Analysis

### cloud.svg Original Path
```
M 40,80
C 40,70 45,60 55,60
C 55,45 65,35 80,35
C 90,25 105,25 115,35
C 130,35 140,45 140,60
C 150,60 155,70 155,80
C 155,90 150,100 140,100
L 55,100
C 45,100 40,90 40,80 Z
```

**Expected Bounds:**
- X: [40, 155] → Width: 115
- Y: [35, 100] → Height: 65

### Path Breakdown
The cloud consists of:
- 1 Move command (M)
- 6 Bezier curve commands (C)
- 1 Line command (L)
- 1 Close path command (Z)

Critical bezier curves that define the outer boundary:
1. Top-left bump: C 40,70 45,60 55,60
2. Top portion: C 55,45 65,35 80,35
3. **Top-right peak**: C 90,25 105,25 115,35 (reaches y=25, the highest point)
4. Right side: C 130,35 140,45 140,60
5. Top-right rounded: C 150,60 155,70 155,80 (**reaches x=155, rightmost point**)
6. Bottom-right: C 155,90 150,100 140,100
7. Bottom edge: L 55,100
8. Bottom-left: C 45,100 40,90 40,80 (returns to start)

## Applied Fixes

### Fix 1: Increased Point Resolution ✅
**Changed:** `shape.getPoints(200)` → `shape.getPoints(500)`
**Locations:**
- modelGenerator.js line 60 (bonding wall outer)
- modelGenerator.js line 64 (bonding wall inner)
- modelGenerator.js line 92 (main wall outer)
- modelGenerator.js line 108 (main wall inner)
- modelGenerator.js line 138 (back plate)
- modelGenerator.js line 229 (offsetShape input)

**Rationale:**
- 6 bezier curves with 200 points = ~33 points per curve
- 6 bezier curves with 500 points = ~83 points per curve
- Higher resolution better captures tight curves

### Fix 2: Increased ClipperLib Precision ✅
**Changed:** `const scale = 10000` → `const scale = 100000`
**Location:** modelGenerator.js line 232

**Rationale:**
- Scale 10000 gives 0.0001 precision
- Scale 100000 gives 0.00001 precision (10x better)
- Reduces rounding errors in integer math

### Fix 3: Added Boundary Verification Logging ✅
**Added:**
- svgParser.js line 90: Log conversion start
- svgParser.js lines 118-130: Log Three.js shape bounds
- modelGenerator.js lines 94-104: Log main wall outer bounds

**Purpose:** Track where/if clipping occurs

## Potential Root Causes

### Hypothesis 1: Bezier Curve Approximation Error ⚠️
**Issue:** getPoints() converts bezier curves to line segments
**Evidence:** Cloud has complex curves that need accurate approximation
**Fix Applied:** Increased from 200 to 500 points
**Status:** Should be resolved

### Hypothesis 2: ClipperLib Rounding/Clipping ⚠️
**Issue:** Integer conversion causes precision loss or path modification
**Evidence:** Scale factor of 10000 gives only 0.0001 precision
**Fix Applied:** Increased scale to 100000
**Status:** Should be resolved

### Hypothesis 3: ClipperLib Modifies Zero-Offset Paths ❓
**Issue:** Even with offset=0, ClipperLib might modify the path
**Evidence:** Need to test if ClipperLib.Execute(solution, 0) returns identical path
**Fix Applied:** None yet - needs testing
**Potential Fix:** Don't use ClipperLib for outer boundary at all

### Hypothesis 4: ExtrudeGeometry Sampling Issue ❓
**Issue:** ExtrudeGeometry might resample the shape internally
**Evidence:** ExtrudeGeometry creates triangular mesh from shape
**Fix Applied:** None
**Potential Fix:** Verify ExtrudeGeometry preserves outer vertices

### Hypothesis 5: Y-Axis Flip Error ❌ (Unlikely)
**Issue:** Y-axis flip might be applied incorrectly
**Evidence:** Code shows `-first.y * scale` consistently
**Status:** Code looks correct

### Hypothesis 6: Paper.js Import Error ❌ (Unlikely)
**Issue:** Paper.js might not parse SVG bezier curves correctly
**Evidence:** Would need to verify Paper.js segment handles
**Status:** Paper.js is well-tested library

## Testing Protocol

### Step 1: Verify Paper.js Parsing
1. Open browser console (F12)
2. Upload cloud.svg
3. Check for: `🎨 Paper.js → Three.js 변환 시작`
4. Verify segment count (should be 8-9 segments for the path)

### Step 2: Verify Three.js Shape Bounds
1. Look for: `✅ Three.js Shape 생성 완료`
2. Expected bounds (Y-flipped):
   - Width: ~115
   - Height: ~65
   - X: [40, 155]
   - Y: [-100, -35] (note: Y is negative due to flip)

### Step 3: Verify Main Wall Outer Bounds
1. Look for: `🔍 메인 벽 외곽선 검증`
2. Expected values:
   - points: 500
   - width: ~115
   - height: ~65

### Step 4: Visual Inspection
1. Check 3D model in viewer
2. Verify cloud shape is complete (not clipped)
3. Compare with original SVG visually

### Step 5: STL Verification
1. Download STL file
2. Open in external 3D viewer (e.g., MeshLab, Fusion 360)
3. Measure outer dimensions
4. Should match: width ≈ 115mm, height ≈ 65mm

## Expected Console Output (After Fix)

```
✅ SVG 파싱 완료: 1개 패스, 크기 115.0×65.0
🎨 Paper.js → Three.js 변환 시작 (segments: 9, scale: 1)
✅ Three.js Shape 생성 완료: {
  width: "115.00",
  height: "65.00",
  bounds: "x[40.00, 155.00], y[-100.00, -35.00]"
}
🔍 메인 벽 외곽선 검증: {
  points: 500,
  minX: "40.00",
  maxX: "155.00",
  minY: "-100.00",
  maxY: "-35.00",
  width: "115.00",
  height: "65.00"
}
✅ ClipperLib offset 성공: 500개 포인트
✅ 본딩턱 벽 생성 (두께: 2.2mm, 높이: 1mm)
✅ 메인 벽 생성 (두께: 1.2mm, 높이: 30mm)
📍 뒷판 중심 좌표: { x: 97.5, y: -67.5 }
✅ 뒷판 생성 완료 (채워진 면 + 구멍) - 타입: circle
✅ 3D 모델 생성 완료
```

## If Problem Persists

### Additional Fix: Bypass ClipperLib for Outer Boundary
If the outer boundary is still being modified, implement this change:

```javascript
// In createMainWall, DON'T create a new Shape with offset outer points
// Instead, use the original shape directly

// CURRENT (potentially problematic):
const outerPoints = shape.getPoints(500)
const wallShape = new THREE.Shape(outerPoints)

// ALTERNATIVE (guarantees original shape):
const wallShape = shape.clone()  // Use original shape
```

### Additional Fix: Use Original Shape for Extrusion
```javascript
// Create the wall by subtracting inner from outer using CSG
// This guarantees the outer boundary is preserved exactly
```

## Success Criteria
✅ Console logs show width ≈ 115, height ≈ 65 at all stages
✅ 3D viewer shows complete cloud (no clipping)
✅ Downloaded STL measures 115×65mm outer boundary
✅ All bezier curves are smooth and complete
