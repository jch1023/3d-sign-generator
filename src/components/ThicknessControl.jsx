import React from 'react'

const ThicknessControl = ({ value, onChange }) => {
  const handleChange = (e) => {
    onChange(parseFloat(e.target.value))
  }

  return (
    <div className="slider-control">
      <label>벽 두께: {value}mm</label>
      <div className="slider-wrapper">
        <input
          type="range"
          min="0.8"
          max="2.0"
          step="0.1"
          value={value}
          onChange={handleChange}
          className="slider"
        />
        <span className="slider-value">{value}mm</span>
      </div>
      <small style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
        간판 벽 두께 (0.8~2.0mm)
      </small>
    </div>
  )
}

export default ThicknessControl