import * as THREE from 'three'
import { SUBTRACTION } from 'three-bvh-csg'
import ClipperLib from 'js-clipper'

/**
 * SVG 패스로부터 3D 간판 모델 생성
 */
export class ModelGenerator {
  constructor() {
    this.model = null
  }

  /**
   * 중공 간판 모델 생성
   * @param {Array} shapes - Three.js Shape 배열
   * @param {Object} params - 파라미터 { height, thickness, holeType, bondingLedge }
   * @returns {THREE.Group} 완성된 3D 모델
   */
  generateHollowSign(shapes, params) {
    const {
      height = 30,
      thickness = 1.2,
      holeType = 'circle',
      bondingLedge = 1  // 본딩턱 높이
    } = params

    const group = new THREE.Group()
    const mainShape = shapes[0]

    // 1. 본딩턱 벽 (1mm 높이, z=0 시작) - SVG 외곽에서 안쪽으로 1.2mm+1mm 두께 테두리, 검은색
    const bondingWall = this.createBondingWall(mainShape, thickness + bondingLedge, bondingLedge, 0x000000)
    bondingWall.position.y = 0
    group.add(bondingWall)

    // 2. 메인 벽 (30mm 높이, 본딩턱 위에 배치) - SVG 외곽 패스 1.2mm 두께, 빨간색
    const mainWall = this.createMainWall(mainShape, thickness, height, 0xff0000)
    mainWall.position.y = bondingLedge  // 본딩턱 높이만큼 위로
    group.add(mainWall)

    // 3. 뒷판 (채워진 면) + 구멍 - 파란색 (메인 벽 위에 배치)
    const backPlate = this.createBackPlateWithHole(mainShape, thickness, holeType)
    backPlate.position.y = bondingLedge + height  // 본딩턱 + 메인 벽 높이만큼 위로
    group.add(backPlate)

    this.model = group
    return group
  }

  /**
   * 본딩턱 벽 생성 (SVG 외곽에서 안쪽으로 두께 설정)
   */
  createBondingWall(shape, wallThickness, height, color) {
    const material = new THREE.MeshStandardMaterial({
      color: color,
      roughness: 0.5,
      metalness: 0.1
    })

    // 외곽선 - 원본 Shape 그대로 사용 (베지어 곡선 보존)
    const wallShape = shape.clone()

    // 안쪽선 (offset)
    const innerShape = this.offsetShape(shape, -wallThickness)
    wallShape.holes.push(innerShape)

    const geometry = new THREE.ExtrudeGeometry(wallShape, {
      depth: height,
      bevelEnabled: false,
      steps: 1,
      curveSegments: 100  // 곡선 세분화
    })
    geometry.rotateX(-Math.PI / 2)

    const mesh = new THREE.Mesh(geometry, material)
    console.log(`✅ 본딩턱 벽 생성 (두께: ${wallThickness}mm, 높이: ${height}mm)`)
    return mesh
  }

  /**
   * 메인 벽 생성 (SVG 외곽 패스 1.2mm 두께)
   */
  createMainWall(shape, wallThickness, height, color) {
    const material = new THREE.MeshStandardMaterial({
      color: color,
      roughness: 0.5,
      metalness: 0.1
    })

    // 외곽선 - 원본 Shape 그대로 사용 (베지어 곡선 보존!)
    const wallShape = shape.clone()

    // 안쪽선 (1.2mm 안쪽)
    const innerShape = this.offsetShape(shape, -wallThickness)
    wallShape.holes.push(innerShape)

    const geometry = new THREE.ExtrudeGeometry(wallShape, {
      depth: height,
      bevelEnabled: false,
      steps: 1,
      curveSegments: 100  // 베지어 곡선 세분화
    })
    geometry.rotateX(-Math.PI / 2)

    const mesh = new THREE.Mesh(geometry, material)
    console.log(`✅ 메인 벽 생성 (두께: ${wallThickness}mm, 높이: ${height}mm, 베지어 곡선 보존)`)
    return mesh
  }


  /**
   * 뒷판 (SVG 전체를 채움) + 구멍
   */
  createBackPlateWithHole(shape, thickness, holeType) {
    const material = new THREE.MeshStandardMaterial({
      color: 0x0000ff,  // 파란색
      roughness: 0.5,
      metalness: 0.1,
      side: THREE.DoubleSide
    })

    // SVG 전체를 채운 Shape - 원본 그대로 사용 (베지어 곡선 보존)
    const backShapeWithHole = shape.clone()

    // 중심 좌표 계산
    const outerPoints = shape.getPoints(500)
    const center = this.calculateShapeCenter(outerPoints)
    console.log('📍 뒷판 중심 좌표:', center)

    // 구멍 Shape (정중앙)
    const holeShape = this.createHoleShapeAtPosition(holeType, center)
    backShapeWithHole.holes.push(holeShape)

    const geometry = new THREE.ExtrudeGeometry(backShapeWithHole, {
      depth: thickness,
      bevelEnabled: false,
      steps: 1,
      curveSegments: 100  // 베지어 곡선 세분화
    })
    geometry.rotateX(-Math.PI / 2)

    const mesh = new THREE.Mesh(geometry, material)
    console.log('✅ 뒷판 생성 완료 (베지어 곡선 보존 + 구멍) - 타입:', holeType)
    return mesh
  }

  /**
   * Shape 중심 좌표 계산 (Bounding Box 중심)
   */
  calculateShapeCenter(points) {
    let minX = Infinity, minY = Infinity
    let maxX = -Infinity, maxY = -Infinity

    points.forEach(p => {
      if (p.x < minX) minX = p.x
      if (p.x > maxX) maxX = p.x
      if (p.y < minY) minY = p.y
      if (p.y > maxY) maxY = p.y
    })

    const center = {
      x: (minX + maxX) / 2,
      y: (minY + maxY) / 2
    }

    console.log('📦 Bounding Box:', { minX, minY, maxX, maxY })
    return center
  }

  /**
   * 특정 위치에 구멍 Shape 생성
   */
  createHoleShapeAtPosition(holeType, center) {
    let holePath

    switch (holeType) {
      case 'circle':
        holePath = new THREE.Path()
        holePath.absarc(center.x, center.y, 10, 0, Math.PI * 2, true)
        console.log('🕳️ 원형 구멍 생성 (지름 20mm) at', center)
        break
      case 'square':
        holePath = new THREE.Path()
        holePath.moveTo(center.x - 10, center.y - 10)
        holePath.lineTo(center.x - 10, center.y + 10)
        holePath.lineTo(center.x + 10, center.y + 10)
        holePath.lineTo(center.x + 10, center.y - 10)
        holePath.lineTo(center.x - 10, center.y - 10)
        console.log('🕳️ 정사각형 구멍 생성 (20×20mm) at', center)
        break
      case 'rectangle':
        holePath = new THREE.Path()
        holePath.moveTo(center.x - 10, center.y - 5)
        holePath.lineTo(center.x - 10, center.y + 5)
        holePath.lineTo(center.x + 10, center.y + 5)
        holePath.lineTo(center.x + 10, center.y - 5)
        holePath.lineTo(center.x - 10, center.y - 5)
        console.log('🕳️ 직사각형 구멍 생성 (20×10mm) at', center)
        break
      default:
        holePath = new THREE.Path()
        holePath.absarc(center.x, center.y, 10, 0, Math.PI * 2, true)
        console.log('🕳️ 기본 원형 구멍 생성 at', center)
    }

    return holePath
  }



  /**
   * Shape를 offset (안쪽/바깥쪽으로 이동)
   * ClipperLib 사용하여 정확한 offset 계산
   * 결과는 Path로 반환 (Shape.holes에 추가하기 위함)
   */
  offsetShape(shape, offset) {
    const points = shape.getPoints(500)  // 높은 해상도로 정확도 향상

    // 원본 경계 확인
    const originalBounds = {
      minX: Math.min(...points.map(p => p.x)),
      maxX: Math.max(...points.map(p => p.x)),
      minY: Math.min(...points.map(p => p.y)),
      maxY: Math.max(...points.map(p => p.y))
    }
    console.log(`🔧 Offset 적용 전 경계:`, {
      width: (originalBounds.maxX - originalBounds.minX).toFixed(2),
      height: (originalBounds.maxY - originalBounds.minY).toFixed(2),
      offset: offset.toFixed(2)
    })

    // ClipperLib 좌표로 변환 (정수 스케일 - 높은 정밀도)
    const scale = 100000
    const path = points.map(p => ({
      X: Math.round(p.x * scale),
      Y: Math.round(p.y * scale)
    }))

    // ClipperOffset 생성 (MiterLimit 설정으로 자기 교차 방지)
    const co = new ClipperLib.ClipperOffset(2, 0.25)  // miterLimit, arcTolerance
    co.AddPath(path, ClipperLib.JoinType.jtMiter, ClipperLib.EndType.etClosedPolygon)

    // Offset 적용
    const solution = []
    co.Execute(solution, offset * scale)

    // 결과 확인
    console.log(`📊 ClipperLib 결과: ${solution.length}개 경로, 첫 경로 ${solution[0]?.length || 0}개 포인트`)

    // 결과가 없으면 원본 Path 반환
    if (solution.length === 0 || solution[0].length === 0) {
      console.warn('⚠️ Offset 실패, 근사 Path 사용')
      return new THREE.Path(points)
    }

    // Three.js Path로 변환 (holes에 사용하기 위함)
    const offsetPoints = solution[0].map(p =>
      new THREE.Vector2(p.X / scale, p.Y / scale)
    )

    // Offset 후 경계 확인
    const offsetBounds = {
      minX: Math.min(...offsetPoints.map(p => p.x)),
      maxX: Math.max(...offsetPoints.map(p => p.x)),
      minY: Math.min(...offsetPoints.map(p => p.y)),
      maxY: Math.max(...offsetPoints.map(p => p.y))
    }
    console.log(`🔧 Offset 적용 후 경계:`, {
      width: (offsetBounds.maxX - offsetBounds.minX).toFixed(2),
      height: (offsetBounds.maxY - offsetBounds.minY).toFixed(2),
      widthChange: ((offsetBounds.maxX - offsetBounds.minX) - (originalBounds.maxX - originalBounds.minX)).toFixed(2),
      heightChange: ((offsetBounds.maxY - offsetBounds.minY) - (originalBounds.maxY - originalBounds.minY)).toFixed(2)
    })

    const newPath = new THREE.Path(offsetPoints)
    return newPath
  }

  /**
   * 모델 반환
   */
  getModel() {
    return this.model
  }
}

export default ModelGenerator
