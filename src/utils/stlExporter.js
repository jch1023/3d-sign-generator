import { STLExporter } from 'three-stdlib'

/**
 * Three.js 모델을 STL 파일로 변환
 */
export class STLExporterUtil {
  constructor() {
    this.exporter = new STLExporter()
  }

  /**
   * 모델을 STL 바이너리로 변환
   * @param {THREE.Object3D} model - Three.js 모델
   * @param {boolean} binary - 바이너리 형식 사용 (기본값: true)
   * @returns {ArrayBuffer|string} STL 데이터
   */
  export(model, binary = true) {
    try {
      const result = this.exporter.parse(model, { binary })
      console.log('✅ STL 변환 완료')
      return result
    } catch (error) {
      console.error('❌ STL 변환 오류:', error)
      throw error
    }
  }

  /**
   * STL 파일 다운로드
   * @param {THREE.Object3D} model - Three.js 모델
   * @param {string} filename - 파일명
   * @param {boolean} binary - 바이너리 형식 (기본값: true)
   */
  download(model, filename = 'sign.stl', binary = true) {
    const stlData = this.export(model, binary)

    const blob = new Blob(
      [stlData],
      { type: binary ? 'application/octet-stream' : 'text/plain' }
    )

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    // 메모리 정리
    URL.revokeObjectURL(url)

    console.log(`✅ ${filename} 다운로드 완료`)
  }

  /**
   * 자동 파일명 생성
   * @param {Object} params - 파라미터 { size, height, thickness }
   * @returns {string} 파일명
   */
  generateFilename(params) {
    const { size, height, thickness } = params
    const date = new Date().toISOString().slice(0, 10)
    return `sign_${size}x${height}x${thickness}mm_${date}.stl`
  }
}

export default STLExporterUtil
