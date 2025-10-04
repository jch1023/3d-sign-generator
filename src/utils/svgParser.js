import paper from 'paper'
import * as THREE from 'three'

/**
 * SVG 파일에서 패스 데이터를 추출하고 분석
 */
export class SVGParser {
  constructor() {
    // Paper.js 초기화 (오프스크린 캔버스 사용)
    if (!paper.project) {
      const canvas = document.createElement('canvas')
      canvas.width = 1000
      canvas.height = 1000
      paper.setup(canvas)
    }
  }

  /**
   * SVG 문자열을 파싱하여 패스 정보 추출
   * @param {string} svgContent - SVG 파일 내용
   * @returns {Object} 패스 정보 { paths, bounds, center }
   */
  async parseSVG(svgContent) {
    try {
      // 기존 프로젝트 클리어
      paper.project.clear()

      // SVG 임포트
      const item = paper.project.importSVG(svgContent)

      if (!item) {
        throw new Error('SVG를 로드할 수 없습니다')
      }

      // 모든 패스 수집
      const paths = []
      item.getItems({ class: paper.Path }).forEach(path => {
        if (path.segments && path.segments.length > 0) {
          paths.push(path)
        }
      })

      if (paths.length === 0) {
        throw new Error('유효한 패스를 찾을 수 없습니다')
      }

      // 전체 바운딩 박스 계산
      const bounds = item.bounds
      const center = bounds.center

      console.log(`✅ SVG 파싱 완료: ${paths.length}개 패스, 크기 ${bounds.width.toFixed(1)}×${bounds.height.toFixed(1)}`)

      return {
        paths,
        bounds: {
          x: bounds.x,
          y: bounds.y,
          width: bounds.width,
          height: bounds.height
        },
        center: {
          x: center.x,
          y: center.y
        },
        item
      }
    } catch (error) {
      console.error('❌ SVG 파싱 오류:', error)
      throw error
    }
  }

  /**
   * 패스를 Three.js Shape으로 변환
   * @param {paper.Path} path - Paper.js 패스
   * @param {number} scale - 스케일 팩터
   * @returns {THREE.Shape} Three.js Shape
   */
  pathToShape(path, scale = 1) {
    const shape = new THREE.Shape()

    const segments = path.segments
    if (segments.length === 0) return shape

    // 첫 번째 점으로 이동
    // SVG 좌표계(Y아래)를 Three.js 좌표계(Y위)로 변환: Y를 반전
    const first = segments[0].point
    shape.moveTo(first.x * scale, -first.y * scale)

    console.log(`🎨 Paper.js → Three.js 변환 시작 (segments: ${segments.length}, scale: ${scale}, closed: ${path.closed})`)

    // 나머지 점들 처리
    for (let i = 1; i < segments.length; i++) {
      const segment = segments[i]
      const point = segment.point
      const prevSeg = segments[i - 1]

      // 곡선 핸들이 있으면 bezierCurveTo, 없으면 lineTo
      if (segment.handleIn.length > 0 || prevSeg.handleOut.length > 0) {
        const cp1 = prevSeg.point.add(prevSeg.handleOut)
        const cp2 = point.add(segment.handleIn)

        shape.bezierCurveTo(
          cp1.x * scale, -cp1.y * scale,
          cp2.x * scale, -cp2.y * scale,
          point.x * scale, -point.y * scale
        )
      } else {
        shape.lineTo(point.x * scale, -point.y * scale)
      }
    }

    // 패스가 닫혀있으면 마지막 세그먼트에서 첫 세그먼트로 돌아가는 곡선 처리
    if (path.closed && segments.length > 0) {
      const lastSeg = segments[segments.length - 1]
      const firstSeg = segments[0]

      // 마지막 점에서 첫 점으로 가는 곡선이 있는지 확인
      if (lastSeg.handleOut.length > 0 || firstSeg.handleIn.length > 0) {
        const cp1 = lastSeg.point.add(lastSeg.handleOut)
        const cp2 = firstSeg.point.add(firstSeg.handleIn)

        shape.bezierCurveTo(
          cp1.x * scale, -cp1.y * scale,
          cp2.x * scale, -cp2.y * scale,
          firstSeg.point.x * scale, -firstSeg.point.y * scale
        )
        console.log(`🔄 닫힌 경로: 마지막→첫 점 베지어 곡선 추가`)
      } else {
        shape.closePath()
      }
    }

    // 변환된 Shape의 경계 확인 (디버깅) - Paper.js bounds와 비교
    console.log(`📋 Paper.js 원본 경계:`, {
      x: path.bounds.x.toFixed(2),
      y: path.bounds.y.toFixed(2),
      width: path.bounds.width.toFixed(2),
      height: path.bounds.height.toFixed(2),
      left: path.bounds.left.toFixed(2),
      right: path.bounds.right.toFixed(2),
      top: path.bounds.top.toFixed(2),
      bottom: path.bounds.bottom.toFixed(2)
    })

    const shapePoints = shape.getPoints(500)
    const bounds = {
      minX: Math.min(...shapePoints.map(p => p.x)),
      maxX: Math.max(...shapePoints.map(p => p.x)),
      minY: Math.min(...shapePoints.map(p => p.y)),
      maxY: Math.max(...shapePoints.map(p => p.y))
    }
    console.log(`✅ Three.js Shape 생성 완료:`, {
      width: (bounds.maxX - bounds.minX).toFixed(2),
      height: (bounds.maxY - bounds.minY).toFixed(2),
      bounds: `x[${bounds.minX.toFixed(2)}, ${bounds.maxX.toFixed(2)}], y[${bounds.minY.toFixed(2)}, ${bounds.maxY.toFixed(2)}]`
    })

    // 차이 계산
    const paperWidth = path.bounds.width * scale
    const paperHeight = path.bounds.height * scale
    const threeWidth = bounds.maxX - bounds.minX
    const threeHeight = bounds.maxY - bounds.minY
    console.log(`🔍 경계 비교:`, {
      widthDiff: (paperWidth - threeWidth).toFixed(2),
      heightDiff: (paperHeight - threeHeight).toFixed(2),
      widthMatch: Math.abs(paperWidth - threeWidth) < 0.1 ? '✅' : '❌',
      heightMatch: Math.abs(paperHeight - threeHeight) < 0.1 ? '✅' : '❌'
    })

    return shape
  }

  /**
   * 패스 단순화 (복잡도 감소)
   * @param {paper.Path} path - Paper.js 패스
   * @param {number} tolerance - 단순화 허용 오차
   */
  simplifyPath(path, tolerance = 1) {
    path.simplify(tolerance)
    return path
  }

  /**
   * 패스 크기 조정
   * @param {paper.Item} item - Paper.js 아이템
   * @param {number} targetSize - 목표 크기 (mm)
   * @returns {number} 적용된 스케일 팩터
   */
  scaleToSize(item, targetSize) {
    const bounds = item.bounds
    const maxDimension = Math.max(bounds.width, bounds.height)
    const scale = targetSize / maxDimension

    item.scale(scale)

    return scale
  }

  /**
   * 패스를 중심으로 이동
   * @param {paper.Item} item - Paper.js 아이템
   */
  centerPath(item) {
    const bounds = item.bounds
    item.position = new paper.Point(0, 0)
  }
}

export default SVGParser
