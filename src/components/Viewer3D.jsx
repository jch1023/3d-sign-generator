import React, { useRef, useEffect } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

const Viewer3D = ({ model }) => {
  const mountRef = useRef(null)
  const sceneRef = useRef(null)
  const rendererRef = useRef(null)
  const cameraRef = useRef(null)
  const controlsRef = useRef(null)
  const frameRef = useRef(null)

  useEffect(() => {
    if (!mountRef.current) return

    // Scene 설정
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0xf0f0f0)
    sceneRef.current = scene

    // Camera 설정
    const camera = new THREE.PerspectiveCamera(
      75,
      mountRef.current.clientWidth / mountRef.current.clientHeight,
      0.1,
      1000
    )
    camera.position.set(150, 100, 150)
    cameraRef.current = camera

    // Renderer 설정
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    mountRef.current.appendChild(renderer.domElement)
    rendererRef.current = renderer

    // Controls 설정
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.05
    controls.enableZoom = true
    controls.enablePan = true
    controlsRef.current = controls

    // 조명 설정
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6)
    scene.add(ambientLight)

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8)
    directionalLight.position.set(100, 100, 50)
    directionalLight.castShadow = true
    directionalLight.shadow.mapSize.width = 2048
    directionalLight.shadow.mapSize.height = 2048
    scene.add(directionalLight)

    // 그리드 헬퍼
    const gridHelper = new THREE.GridHelper(200, 20, 0xcccccc, 0xcccccc)
    scene.add(gridHelper)

    // 축 헬퍼
    const axesHelper = new THREE.AxesHelper(50)
    scene.add(axesHelper)

    // 기본 큐브 (모델이 없을 때)
    if (!model) {
      const geometry = new THREE.BoxGeometry(70, 30, 30)
      const material = new THREE.MeshStandardMaterial({ 
        color: 0xcccccc,
        transparent: true,
        opacity: 0.3,
        wireframe: true
      })
      const cube = new THREE.Mesh(geometry, material)
      cube.position.y = 15
      scene.add(cube)

      // 텍스트 추가
      const loader = new THREE.FontLoader()
      // 기본 텍스트는 생략하고 간단한 큐브만 표시
    }

    // 애니메이션 루프
    const animate = () => {
      frameRef.current = requestAnimationFrame(animate)
      controls.update()
      renderer.render(scene, camera)
    }
    animate()

    // 윈도우 리사이즈 핸들러
    const handleResize = () => {
      if (!mountRef.current) return
      
      camera.aspect = mountRef.current.clientWidth / mountRef.current.clientHeight
      camera.updateProjectionMatrix()
      renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight)
    }
    window.addEventListener('resize', handleResize)

    // 클린업
    return () => {
      window.removeEventListener('resize', handleResize)
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current)
      }
      if (mountRef.current && renderer.domElement) {
        mountRef.current.removeChild(renderer.domElement)
      }
      renderer.dispose()
    }
  }, [])

  // 모델 변경 시 업데이트
  useEffect(() => {
    if (!sceneRef.current || !model) return

    // 기존 모델 제거 (그리드, 축, 조명 제외)
    const objectsToRemove = []
    sceneRef.current.traverse((child) => {
      if (child.isMesh && child.geometry.type === 'BoxGeometry') {
        objectsToRemove.push(child)
      }
    })
    objectsToRemove.forEach(obj => sceneRef.current.remove(obj))

    // 새 모델 추가 (임시로 검은색 큐브)
    const geometry = new THREE.BoxGeometry(70, 30, 30)
    const material = new THREE.MeshStandardMaterial({ 
      color: 0x000000,
      roughness: 0.5,
      metalness: 0.1
    })
    const newMesh = new THREE.Mesh(geometry, material)
    newMesh.position.y = 15
    newMesh.castShadow = true
    newMesh.receiveShadow = true
    sceneRef.current.add(newMesh)

    // 카메라 위치 조정
    if (controlsRef.current) {
      controlsRef.current.reset()
    }
  }, [model])

  return (
    <div 
      ref={mountRef} 
      style={{ 
        width: '100%', 
        height: '100%',
        cursor: 'grab'
      }}
    />
  )
}

export default Viewer3D