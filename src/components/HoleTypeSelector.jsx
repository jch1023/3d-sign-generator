import React from 'react'

const HoleTypeSelector = ({ value, onChange }) => {
  const holeTypes = [
    { id: 'circle', label: '⭕ 원형 (Ø30mm)', description: '일반적인 LED 컨트롤러용' },
    { id: 'square', label: '⬜ 정사각형 (30×30mm)', description: '스위치나 센서용' },
    { id: 'rectangle', label: '▭ 직사각형 (40×20mm)', description: 'USB 포트나 전선용' }
  ]

  return (
    <div className="radio-group">
      {holeTypes.map(type => (
        <div key={type.id} className="radio-option">
          <input
            type="radio"
            id={type.id}
            name="holeType"
            value={type.id}
            checked={value === type.id}
            onChange={(e) => onChange(e.target.value)}
          />
          <div>
            <label htmlFor={type.id}>
              {type.label}
            </label>
            <div style={{ 
              fontSize: '0.8rem', 
              color: 'var(--text-secondary)',
              marginTop: '2px'
            }}>
              {type.description}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export default HoleTypeSelector