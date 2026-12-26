import React from 'react';
import './SortControl.css';

const SortControls = ({ sortBy, sortOrder, onSort }) => {
    // 排序选项描述
    const descriptions = {
        granularity: '情感粒度表示情绪的细致程度。粒度越高，字迹越清晰。',
        valence: '红框表示偏积极的情绪，蓝框表示中性或偏消极的情绪。',
        intensity: '情绪越强烈，字色越深。',
        complexity: '复杂度表示情绪的混合与复杂程度。越高越复杂。在可视化中，体现为字符的翻转效果。',
        createdAt: '点击词条，看看它背后的故事。再次点击排序项可切换顺序。'
    };

    return (
        <div className="sort-control-container">
            <div className="sort-controls">
                <button 
                    className={`sort-button ${sortBy === 'createdAt' ? 'active' : ''}`}
                    onClick={() => onSort('createdAt')}
                >
                    创作时间 {sortBy === 'createdAt' && (sortOrder === 'asc' ? '↑' : '↓')}
                </button>
                <button 
                    className={`sort-button ${sortBy === 'granularity' ? 'active' : ''}`}
                    onClick={() => onSort('granularity')}
                >
                    粒度 {sortBy === 'granularity' && (sortOrder === 'asc' ? '↑' : '↓')}
                </button>
                <button 
                    className={`sort-button ${sortBy === 'valence' ? 'active' : ''}`}
                    onClick={() => onSort('valence')}
                >
                    效价 {sortBy === 'valence' && (sortOrder === 'asc' ? '↑' : '↓')}
                </button>
                <button 
                    className={`sort-button ${sortBy === 'intensity' ? 'active' : ''}`}
                    onClick={() => onSort('intensity')}
                >
                    强度 {sortBy === 'intensity' && (sortOrder === 'asc' ? '↑' : '↓')}
                </button>
                <button 
                    className={`sort-button ${sortBy === 'complexity' ? 'active' : ''}`}
                    onClick={() => onSort('complexity')}
                >
                    复杂度 {sortBy === 'complexity' && (sortOrder === 'asc' ? '↑' : '↓')}
                </button>
            </div>
            
            {/* 显示当前激活选项的描述 */}
            {sortBy && (
                <div className="sort-description">
                    {descriptions[sortBy]}
                </div>
            )}
        </div>
    );
};

export default SortControls; 