import React, { useState, useRef, useEffect } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import SVGParser from './utils/svgParser'
import ModelGenerator from './utils/modelGenerator'
import STLExporterUtil from './utils/stlExporter'
import './App.css'

// 3D 뷰어 컴포넌트
const Viewer3D = ({ model }) => {
  const mountRef = useRef(null)
  const sceneRef = useRef(null)
  const rendererRef = useRef(null)
  const controlsRef = useRef(null)

  useEffect(() => {
    if (!mountRef.current) return

    // Three.js 초기 설정
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0xf0f0f0)
    sceneRef.current = scene

    const camera = new THREE.PerspectiveCamera(
      45,
      mountRef.current.clientWidth / mountRef.current.clientHeight,
      0.1,
      1000
    )
    camera.position.set(100, 80, 100)

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight)
    renderer.setPixelRatio(window.devicePixelRatio)
    mountRef.current.appendChild(renderer.domElement)
    rendererRef.current = renderer

    // 조명
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6)
    scene.add(ambientLight)

    const directionalLight1 = new THREE.DirectionalLight(0xffffff, 0.8)
    directionalLight1.position.set(50, 50, 50)
    scene.add(directionalLight1)

    const directionalLight2 = new THREE.DirectionalLight(0xffffff, 0.4)
    directionalLight2.position.set(-50, 30, -50)
    scene.add(directionalLight2)

    // 컨트롤
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.05
    controls.minDistance = 10
    controls.maxDistance = 500
    controlsRef.current = controls

    // 그리드
    const gridHelper = new THREE.GridHelper(200, 20, 0xcccccc, 0xcccccc)
    scene.add(gridHelper)

    // 렌더링 루프
    let animationId
    const animate = () => {
      animationId = requestAnimationFrame(animate)
      controls.update()
      renderer.render(scene, camera)
    }
    animate()

    // 리사이즈 핸들러
    const handleResize = () => {
      if (!mountRef.current) return
      const width = mountRef.current.clientWidth
      const height = mountRef.current.clientHeight
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height)
    }
    window.addEventListener('resize', handleResize)

    // 클린업
    return () => {
      window.removeEventListener('resize', handleResize)
      cancelAnimationFrame(animationId)

      if (mountRef.current && renderer.domElement) {
        mountRef.current.removeChild(renderer.domElement)
      }

      controls.dispose()
      renderer.dispose()

      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose()
        if (object.material) {
          if (Array.isArray(object.material)) {
            object.material.forEach(m => m.dispose())
          } else {
            object.material.dispose()
          }
        }
      })
      scene.clear()
    }
  }, [])

  // 모델 업데이트
  useEffect(() => {
    if (!sceneRef.current || !model) return

    const scene = sceneRef.current

    // 기존 모델 제거
    const existingModel = scene.getObjectByName('signModel')
    if (existingModel) {
      scene.remove(existingModel)
      existingModel.traverse((object) => {
        if (object.geometry) object.geometry.dispose()
        if (object.material) {
          if (Array.isArray(object.material)) {
            object.material.forEach(m => m.dispose())
          } else {
            object.material.dispose()
          }
        }
      })
    }

    // 새 모델 추가
    model.name = 'signModel'
    scene.add(model)

    // 카메라 위치 조정
    const box = new THREE.Box3().setFromObject(model)
    const size = box.getSize(new THREE.Vector3())
    const maxDim = Math.max(size.x, size.y, size.z)

    if (controlsRef.current) {
      controlsRef.current.target.set(0, size.y / 2, 0)
      controlsRef.current.update()
    }

  }, [model])

  return <div ref={mountRef} style={{ width: '100%', height: '100%' }} />
}

function App() {
  // 전역 상태
  const [appState, setAppState] = useState({
    // 파일
    file: null,
    fileName: "",
    svgData: null,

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
  })

  // 상태 업데이트 헬퍼
  const updateState = (updates) => {
    setAppState(prev => ({ ...prev, ...updates }))
  }

  // 파일 처리
  const handleFileUpload = (file) => {
    updateState({
      file,
      fileName: file.name,
      error: null
    })
  }

  // 설정 변경
  const handleSettingChange = (key, value) => {
    updateState({ [key]: value })
  }

  // 설정 변경 시 모델 재생성 (디바운스)
  useEffect(() => {
    if (!appState.svgData) return

    const timer = setTimeout(() => {
      regenerateModel()
    }, 300)  // 300ms 디바운스

    return () => clearTimeout(timer)
  }, [appState.size, appState.height, appState.thickness, appState.holeType])  // eslint-disable-line react-hooks/exhaustive-deps

  // 파일 선택 처리
  const handleFileChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      processFile(file)
    }
  }

  // 드래그 앤 드롭 처리
  const handleFileDrop = (e) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file) {
      processFile(file)
    }
  }

  // 파일 처리
  const processFile = (file) => {
    // 파일 형식 검사
    const validTypes = ['image/svg+xml', 'application/pdf']
    const validExtensions = ['.svg', '.pdf']
    const fileExtension = '.' + file.name.split('.').pop().toLowerCase()
    
    if (!validTypes.includes(file.type) && !validExtensions.includes(fileExtension)) {
      updateState({ 
        error: '⚠️ SVG 또는 PDF 파일만 업로드 가능합니다',
        file: null,
        fileName: ''
      })
      return
    }

    // 파일 크기 검사 (10MB 제한)
    if (file.size > 10 * 1024 * 1024) {
      updateState({ 
        error: '❌ 파일 크기가 너무 큽니다 (10MB 제한)',
        file: null,
        fileName: ''
      })
      return
    }

    // 파일 읽기 시작
    updateState({
      file,
      fileName: file.name,
      error: null,
      isGenerating: false,
      model: null
    })

    // SVG 파일 읽기
    if (fileExtension === '.svg') {
      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          const svgContent = e.target.result
          processSVG(svgContent)
        } catch (error) {
          updateState({ 
            error: '❌ SVG 파일을 읽을 수 없습니다',
            file: null,
            fileName: ''
          })
        }
      }
      reader.readAsText(file)
    }
  }

  // SVG 처리
  const processSVG = async (svgContent) => {
    try {
      updateState({ isGenerating: true })

      // SVG 파서로 패스 추출
      const svgParser = new SVGParser()
      const svgData = await svgParser.parseSVG(svgContent)

      console.log(`SVG 분석 완료: ${svgData.bounds.width.toFixed(1)}x${svgData.bounds.height.toFixed(1)}`)

      updateState({
        dimensions: {
          width: svgData.bounds.width,
          height: svgData.bounds.height
        },
        svgData,  // SVG 데이터 저장
        error: null,
        isGenerating: false
      })

      // 자동으로 모델 생성
      generateModelFromSVG(svgData)

    } catch (error) {
      updateState({
        error: `❌ SVG 처리 오류: ${error.message}`,
        dimensions: { width: 0, height: 0 },
        isGenerating: false
      })
    }
  }

  // SVG 데이터로부터 모델 생성
  const generateModelFromSVG = (svgData) => {
    try {
      updateState({ isGenerating: true })

      const svgParser = new SVGParser()
      const modelGen = new ModelGenerator()

      // SVG 크기에 맞춰 스케일 계산
      const maxDimension = Math.max(svgData.bounds.width, svgData.bounds.height)
      const scale = appState.size / maxDimension

      console.log(`📏 스케일 계산: SVG ${maxDimension.toFixed(1)}mm → ${appState.size}mm (scale: ${scale.toFixed(3)})`)

      // SVG 패스를 Three.js Shape으로 변환 (스케일 적용)
      const shapes = svgData.paths.map(path => {
        return svgParser.pathToShape(path, scale)
      })

      if (shapes.length === 0) {
        throw new Error('변환할 패스가 없습니다')
      }

      // 3D 모델 생성
      const model3D = modelGen.generateHollowSign(shapes, {
        height: appState.height,
        thickness: appState.thickness,
        holeType: appState.holeType,
        bondingLedge: 1
      })

      // 모델을 중심에 배치하되 Y축은 0 이상으로 유지
      const box = new THREE.Box3().setFromObject(model3D)
      const center = box.getCenter(new THREE.Vector3())

      // X, Z 중심으로 이동하되 Y는 0에 위치
      model3D.position.set(-center.x, 0, -center.z)

      updateState({
        model: model3D,
        isGenerating: false,
        error: null
      })

      console.log('✅ 3D 모델 생성 완료')

    } catch (error) {
      console.error('❌ 모델 생성 오류:', error)
      updateState({
        error: `모델 생성 오류: ${error.message}`,
        isGenerating: false
      })
    }
  }

  // 모델 재생성 (설정 변경 시)
  const regenerateModel = () => {
    if (appState.svgData) {
      generateModelFromSVG(appState.svgData)
    }
  }

  // STL 다운로드
  const downloadSTL = () => {
    if (!appState.model) {
      updateState({ error: '다운로드할 모델이 없습니다' })
      return
    }

    try {
      const exporter = new STLExporterUtil()
      const filename = exporter.generateFilename({
        size: appState.size,
        height: appState.height,
        thickness: appState.thickness
      })

      exporter.download(appState.model, filename, true)

      console.log('✅ STL 파일 다운로드 완료')

    } catch (error) {
      console.error('❌ STL 다운로드 오류:', error)
      updateState({ error: `STL 다운로드 실패: ${error.message}` })
    }
  }

  return (
    <div className="app">
      {/* 상단 헤더 */}
      <div style={{
        height: '60px',
        background: '#2c3e50',
        color: 'white',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 20px'
      }}>
        <h1 style={{ margin: 0, fontSize: '1.5rem' }}>🎯 3D 간판 생성기</h1>
        <button
          onClick={downloadSTL}
          disabled={!appState.model}
          style={{
            background: appState.model ? '#3498db' : '#95a5a6',
            color: 'white',
            border: 'none',
            padding: '10px 20px',
            borderRadius: '4px',
            cursor: appState.model ? 'pointer' : 'not-allowed',
            fontSize: '1rem'
          }}
        >
          📥 STL 다운로드
        </button>
      </div>

      {/* 메인 레이아웃 */}
      <div className="main-layout">
        {/* 사이드바 */}
        <div className="sidebar">
          <div className="control-section">
            <h3>📁 파일 업로드</h3>
            <div 
              style={{ 
                border: `2px dashed ${appState.fileName ? '#28a745' : '#dee2e6'}`, 
                borderRadius: '8px', 
                padding: '20px', 
                textAlign: 'center',
                cursor: 'pointer',
                background: appState.fileName ? '#f8fff9' : 'white'
              }}
              onClick={() => document.getElementById('file-input').click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleFileDrop}
            >
              <input
                id="file-input"
                type="file"
                accept=".svg,.pdf"
                style={{ display: 'none' }}
                onChange={handleFileChange}
              />
              <div style={{ fontSize: '2rem', marginBottom: '8px' }}>
                {appState.fileName ? '📄' : '📁'}
              </div>
              <div style={{ fontSize: '0.9rem', color: '#6c757d' }}>
                {appState.fileName ? (
                  <>
                    <strong>{appState.fileName}</strong>
                    <br />
                    클릭하여 다른 파일 선택
                  </>
                ) : (
                  <>
                    SVG 또는 PDF 파일을 업로드하세요
                    <br />
                    클릭하거나 드래그 앤 드롭
                  </>
                )}
              </div>
            </div>
            {appState.error && (
              <div style={{
                background: '#f8d7da',
                color: '#721c24',
                padding: '8px',
                borderRadius: '4px',
                fontSize: '0.9rem',
                marginTop: '8px'
              }}>
                {appState.error}
              </div>
            )}
            {appState.isGenerating && (
              <div style={{
                background: '#d1ecf1',
                color: '#0c5460',
                padding: '8px',
                borderRadius: '4px',
                fontSize: '0.9rem',
                marginTop: '8px',
                textAlign: 'center'
              }}>
                🔄 모델 생성 중...
              </div>
            )}
          </div>

          <div className="control-section">
            <h3>📏 크기 조절</h3>
            <label>크기: {appState.size}mm</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '8px' }}>
              <input 
                type="range" 
                min="40" 
                max="100" 
                step="5" 
                value={appState.size}
                className="slider"
                onChange={(e) => handleSettingChange('size', parseInt(e.target.value))}
              />
              <span style={{ minWidth: '60px', textAlign: 'right' }}>{appState.size}mm</span>
            </div>
          </div>

          <div className="control-section">
            <h3>📐 높이 조절</h3>
            <label>높이: {appState.height}mm</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '8px' }}>
              <input 
                type="range" 
                min="20" 
                max="40" 
                step="2" 
                value={appState.height}
                className="slider"
                onChange={(e) => handleSettingChange('height', parseInt(e.target.value))}
              />
              <span style={{ minWidth: '60px', textAlign: 'right' }}>{appState.height}mm</span>
            </div>
          </div>

          <div className="control-section">
            <h3>🧱 두께 조절</h3>
            <label>벽 두께: {appState.thickness}mm</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '8px' }}>
              <input 
                type="range" 
                min="0.8" 
                max="2.0" 
                step="0.1" 
                value={appState.thickness}
                className="slider"
                onChange={(e) => handleSettingChange('thickness', parseFloat(e.target.value))}
              />
              <span style={{ minWidth: '60px', textAlign: 'right' }}>{appState.thickness}mm</span>
            </div>
          </div>

          <div className="control-section">
            <h3>🕳️ 구멍 타입</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input 
                  type="radio" 
                  name="holeType" 
                  value="circle"
                  checked={appState.holeType === 'circle'}
                  onChange={(e) => handleSettingChange('holeType', e.target.value)}
                />
                ⭕ 원형 (Ø30mm)
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input 
                  type="radio" 
                  name="holeType" 
                  value="square"
                  checked={appState.holeType === 'square'}
                  onChange={(e) => handleSettingChange('holeType', e.target.value)}
                />
                ⬜ 정사각형 (30×30mm)
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input 
                  type="radio" 
                  name="holeType" 
                  value="rectangle"
                  checked={appState.holeType === 'rectangle'}
                  onChange={(e) => handleSettingChange('holeType', e.target.value)}
                />
                ▭ 직사각형 (40×20mm)
              </label>
            </div>
          </div>
        </div>

        {/* 메인 콘텐츠 */}
        <div className="main-content">
          <div className="viewer-container" style={{
            flex: 1,
            background: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            position: 'relative'
          }}>
            {appState.model ? (
              <Viewer3D model={appState.model} />
            ) : (
              <div style={{ textAlign: 'center', color: '#6c757d' }}>
                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📁</div>
                <p>SVG 파일을 업로드하여 3D 모델을 생성하세요</p>
              </div>
            )}
          </div>

          <div className="info-bar">
            <span>📐 크기: {appState.size}mm | 높이: {appState.height}mm | 두께: {appState.thickness}mm</span>
            <span>🎯 3D 간판 생성기 v1.0</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default App