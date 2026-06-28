/**
 * Real-Time Emotion Display Component - Optimized for smooth rendering
 */
import { memo } from 'react';
import PropTypes from 'prop-types';

const EmotionBar = memo(({ name, value, color, icon }) => {
  const pct = Math.min(value * 100, 100);
  return (
    <div className="flex items-center gap-2">
      <span className="text-sm font-semibold w-20 text-slate-700 shrink-0">
        {icon} {name}
      </span>
      <div className="flex-1 bg-gray-200 rounded-full h-6 overflow-hidden">
        <div
          className={`${color} h-full flex items-center justify-center text-xs font-bold text-white rounded-full`}
          style={{
            width: `${pct}%`,
            transition: 'width 300ms ease-out',
            willChange: 'width',
            minWidth: pct > 0 ? '1.5rem' : '0',
          }}
        >
          {pct > 10 && `${Math.round(pct)}%`}
        </div>
      </div>
    </div>
  );
});
EmotionBar.displayName = 'EmotionBar';

const emotionConfig = [
  { key: 'happy',     name: 'Happy',     color: 'bg-yellow-500', icon: '😊' },
  { key: 'sad',       name: 'Sad',       color: 'bg-blue-500',   icon: '😢' },
  { key: 'angry',     name: 'Angry',     color: 'bg-red-500',    icon: '😠' },
  { key: 'fearful',   name: 'Fearful',   color: 'bg-purple-500', icon: '😨' },
  { key: 'surprised', name: 'Surprised', color: 'bg-pink-500',   icon: '😲' },
  { key: 'neutral',   name: 'Neutral',   color: 'bg-gray-500',   icon: '😐' },
];

const stressColors = {
  low:    { color: 'bg-green-500',  icon: '😌', label: 'Low Stress'    },
  medium: { color: 'bg-yellow-500', icon: '😟', label: 'Medium Stress' },
  high:   { color: 'bg-red-500',    icon: '😰', label: 'High Stress'   },
};

export const EmotionDisplay = memo(function EmotionDisplay({ emotions, stressLevel, detectionActive }) {
  const emotionList = emotionConfig.map(e => ({ ...e, value: emotions[e.key] || 0 }));
  const dominantEmotion = emotionList.reduce((prev, cur) => prev.value > cur.value ? prev : cur);
  const currentStressStyle = stressColors[stressLevel?.level || 'low'];

  return (
    <div className="bg-gradient-to-br from-blue-50 to-cyan-50 border border-blue-200 rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-bold text-blue-900">
          {detectionActive ? '👁️ Live Emotion Detection' : '⏸️ Detection Paused'}
        </h3>
        <div className={`w-3 h-3 rounded-full ${detectionActive ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`} />
      </div>

      {detectionActive && (
        <>
          {/* DOMINANT EMOTION & STRESS LEVEL */}
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div className="bg-white rounded-lg p-3 border-2 border-blue-300 text-center">
              <div className="text-3xl mb-1">{dominantEmotion.icon}</div>
              <div className="text-xs text-slate-600">Primary Emotion</div>
              <div className="text-lg font-bold text-blue-900">{dominantEmotion.name}</div>
              <div className="text-xs text-slate-500">{(dominantEmotion.value * 100).toFixed(1)}%</div>
            </div>

            <div
              className={`${currentStressStyle.color} rounded-lg p-3 text-white text-center transition-colors duration-300`}
              style={{ transition: 'background-color 300ms ease-out' }}
            >
              <div className="text-3xl mb-1">{currentStressStyle.icon}</div>
              <div className="text-xs opacity-90">Stress Level</div>
              <div className="text-lg font-bold">{currentStressStyle.label}</div>
              <div className="text-xs opacity-75">Score: {stressLevel?.score || 0}%</div>
            </div>
          </div>

          {/* STRESS INDICATORS */}
          {stressLevel?.indicators && (
            <div className="bg-white rounded-lg p-3 mb-3 border border-slate-200">
              <div className="text-xs font-semibold text-slate-700 mb-2">📊 Stress Indicators</div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-slate-50 p-2 rounded">
                  <span className="text-slate-600">Emotion:</span>
                  <span className="font-semibold text-slate-800 ml-1">{stressLevel.indicators.emotion}</span>
                </div>
                <div className="bg-slate-50 p-2 rounded">
                  <span className="text-slate-600">Blink Rate:</span>
                  <span className="font-semibold text-slate-800 ml-1">{stressLevel.indicators.blinkRate}/min</span>
                </div>
                <div className="bg-slate-50 p-2 rounded">
                  <span className="text-slate-600">Gaze Away:</span>
                  <span className="font-semibold text-slate-800 ml-1">{stressLevel.indicators.gazeAway}%</span>
                </div>
                <div className="bg-slate-50 p-2 rounded">
                  <span className="text-slate-600">Focus:</span>
                  <span className="font-semibold text-slate-800 ml-1">{Math.round(stressLevel.indicators.focus)}%</span>
                </div>
                <div className="bg-slate-50 p-2 rounded col-span-2">
                  <span className="text-slate-600">Head Movement:</span>
                  <span className="font-semibold text-slate-800 ml-1">{stressLevel.indicators.headMovement}</span>
                </div>
              </div>
            </div>
          )}

          {/* EMOTION BARS */}
          <div className="space-y-2">
            {emotionList.map((emotion) => (
              <EmotionBar
                key={emotion.key}
                name={emotion.name}
                value={emotion.value}
                color={emotion.color}
                icon={emotion.icon}
              />
            ))}
          </div>
        </>
      )}

      {!detectionActive && (
        <div className="text-center py-4 text-slate-600 text-sm">
          Start monitoring to see live emotions and stress levels
        </div>
      )}
    </div>
  );
});

EmotionDisplay.propTypes = {
  emotions: PropTypes.shape({
    happy:     PropTypes.number,
    sad:       PropTypes.number,
    angry:     PropTypes.number,
    fearful:   PropTypes.number,
    surprised: PropTypes.number,
    neutral:   PropTypes.number,
  }).isRequired,
  stressLevel: PropTypes.shape({
    level: PropTypes.oneOf(['low', 'medium', 'high']),
    score: PropTypes.number,
    indicators: PropTypes.shape({
      emotion:       PropTypes.string,
      blinkRate:     PropTypes.number,
      gazeAway:      PropTypes.number,
      headMovement:  PropTypes.string,
      focus:         PropTypes.number,
    }),
  }),
  detectionActive: PropTypes.bool.isRequired,
};
