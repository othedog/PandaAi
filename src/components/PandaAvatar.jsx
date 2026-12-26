import React from 'react';

export default function PandaAvatar({ state = 'idle', danceCombo = 0, eyeTracking = 0 }) {
  const isSpeaking = ['talking', 'sing', 'dance', 'jump', 'stretch', 'walk', 'hidepeek', 'eat', 'walkcake', 'walkwindow', 'walkcake-return', 'walkwindowreturn'].includes(state);
  const isKissing = state === 'kissApproach' || state === 'kiss' || state === 'kissRetreat';
  const danceClass = state === 'dance' ? `dance-combo-${danceCombo}` : '';

  if (state === 'windowpeek' || state === 'windowreturn') {
    return (
      <div className={`panda-avatar-box state-${state}`}>
        <svg
          viewBox="0 0 200 200"
          width="185"
          height="185"
          xmlns="http://www.w3.org/2000/svg"
          className="panda-svg windowpeek-svg"
        >
          {/* Back and shoulders: Panda is facing the sunset, away from the screen. */}
          <ellipse cx="100" cy="170" rx="38" ry="32" fill="#fffaf8" stroke="#e8dcd8" strokeWidth="2" />
          <path d="M 72 143 Q 60 151 53 168" fill="none" stroke="#232023" strokeWidth="16" strokeLinecap="round" />
          <path d="M 128 143 Q 140 151 147 168" fill="none" stroke="#232023" strokeWidth="16" strokeLinecap="round" />

          {/* Ears sit behind a plain back-of-head silhouette. */}
          <circle cx="58" cy="55" r="22" fill="#232023" />
          <circle cx="142" cy="55" r="22" fill="#232023" />
          <g className="windowpeek-head">
            <ellipse cx="100" cy="88" rx="50" ry="48" fill="#fffaf8" stroke="#e8dcd8" strokeWidth="2" />
            <path d="M 87 113 Q 100 119 113 113" fill="none" stroke="#eee5e2" strokeWidth="2" strokeLinecap="round" />
          </g>

          {/* Bow remains visible from behind while Panda looks out. */}
          <g transform="translate(132, 38) rotate(22)">
            <ellipse cx="-14" cy="0" rx="13" ry="9" fill="#d64545" />
            <ellipse cx="14" cy="0" rx="13" ry="9" fill="#d64545" />
            <circle cx="0" cy="0" r="6" fill="#f06565" />
          </g>
        </svg>
      </div>
    );
  }

  return (
    <div className={`panda-avatar-box state-${state} ${danceClass}`}>
      <svg
        viewBox="0 0 200 200"
        width="185"
        height="185"
        xmlns="http://www.w3.org/2000/svg"
        className="panda-svg"
      >
        {/* Ears */}
        <g className="panda-ears">
          <circle cx="58" cy="52" r="22" fill="#232023" />
          <circle cx="58" cy="52" r="11" fill="#ffb3ba" />
          <circle cx="142" cy="52" r="22" fill="#232023" />
          <circle cx="142" cy="52" r="11" fill="#ffb3ba" />
        </g>

        {/* Cute Red Girly Ribbon Bow */}
        <g transform="translate(132, 34) rotate(22)">
          <ellipse cx="-14" cy="0" rx="13" ry="9" fill="#d64545" />
          <ellipse cx="14" cy="0" rx="13" ry="9" fill="#d64545" />
          <circle cx="0" cy="0" r="6" fill="#f06565" />
        </g>

        {/* Legs / Feet */}
        <g className="panda-legs">
          <rect x="68" y="156" width="24" height="28" rx="12" fill="#232023" />
          <rect x="108" y="156" width="24" height="28" rx="12" fill="#232023" />
        </g>

        {/* Arms */}
        <g className="panda-arm left-arm">
          <ellipse cx="52" cy="132" rx="14" ry="26" transform="rotate(28 52 132)" fill="#232023" />
        </g>
        <g className="panda-arm right-arm">
          <ellipse cx="148" cy="132" rx="14" ry="26" transform="rotate(-28 148 132)" fill="#232023" />
        </g>

        {/* Body */}
        <ellipse className="panda-body" cx="100" cy="136" rx="44" ry="38" fill="#fffaf8" stroke="#e8dcd8" strokeWidth="2" />

        {/* Cute Red Collar & Mini Bow */}
        <path
          className="panda-collar"
          d="M 68 112 Q 100 124 132 112"
          fill="none"
          stroke="#d64545"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <g className="panda-collar-bow" transform="translate(100, 118)">
          <ellipse cx="-7" cy="0" rx="6" ry="4" fill="#d64545" />
          <ellipse cx="7" cy="0" rx="6" ry="4" fill="#d64545" />
          <circle cx="0" cy="0" r="3.5" fill="#f06565" />
        </g>

        {/* Head */}
        <g className="panda-head">
          <ellipse cx="100" cy="82" rx="52" ry="46" fill="#fffaf8" stroke="#e8dcd8" strokeWidth="2" />

          {/* Eye Patches */}
          <ellipse cx="76" cy="80" rx="16" ry="13" transform="rotate(-14 76 80)" fill="#232023" />
          <ellipse cx="124" cy="80" rx="16" ry="13" transform="rotate(14 124 80)" fill="#232023" />

          {state === 'sleep' || state === 'sleepSettling' || state === 'waking' ? (
            <g className="panda-closed-eyes">
              <path d="M 67 81 Q 76 87 85 81" fill="none" stroke="#fffaf8" strokeWidth="3" strokeLinecap="round" />
              <path d="M 115 81 Q 124 87 133 81" fill="none" stroke="#fffaf8" strokeWidth="3" strokeLinecap="round" />
            </g>
          ) : isKissing ? (
            <g className="panda-kiss-eyes">
              <path d="M 67 80 Q 76 72 85 80" fill="none" stroke="#232023" strokeWidth="3" strokeLinecap="round" />
              <path d="M 115 80 Q 124 72 133 80" fill="none" stroke="#232023" strokeWidth="3" strokeLinecap="round" />
            </g>
          ) : (
            <g className="panda-eyes-open">
              <line x1="60" y1="70" x2="66" y2="74" stroke="#181517" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="140" y1="70" x2="134" y2="74" stroke="#181517" strokeWidth="2.5" strokeLinecap="round" />
              <g className="panda-pupils" style={{ transform: `translate(${eyeTracking}px, 0)` }}>
                <circle cx="77" cy="79" r="6" fill="#0d0c0d" />
                <circle cx="123" cy="79" r="6" fill="#0d0c0d" />
                <circle cx="79" cy="77" r="2.2" fill="#ffffff" />
                <circle cx="125" cy="77" r="2.2" fill="#ffffff" />
              </g>
            </g>
          )}

          {/* Blush Cheeks */}
          <ellipse cx="62" cy="94" rx="9" ry="5" fill="#ff9aa2" opacity="0.65" />
          <ellipse cx="138" cy="94" rx="9" ry="5" fill="#ff9aa2" opacity="0.65" />

          {/* Nose */}
          <ellipse cx="100" cy="92" rx="7" ry="5" fill="#232023" />

          {/* Mouth (animated open-close when speaking/singing/active) */}
          {isKissing ? (
            <ellipse className="panda-kiss-mouth" cx="100" cy="105" rx="5" ry="7" fill="#d64545" />
          ) : isSpeaking ? (
            <ellipse className="panda-mouth-open" cx="100" cy="105" rx="8" ry="6" fill="#d64545" />
          ) : (
            <path
              d="M 92 103 Q 100 110 108 103"
              fill="none"
              stroke="#232023"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          )}
        </g>

        {/* Raised paw cupping the ear while Panda listens */}
        <g className="listen-arm" aria-hidden="true">
          <path
            d="M 143 132 C 157 111 162 91 154 70"
            fill="none"
            stroke="#232023"
            strokeWidth="16"
            strokeLinecap="round"
          />
          <circle cx="154" cy="65" r="10" fill="#232023" />
          <circle cx="157" cy="62" r="3" fill="#5a5055" />
        </g>

        {/* Cake bite and paw while Panda is eating */}
        <g className="eat-hand" aria-hidden="true">
          <path
            d="M 147 134 Q 136 126 128 116 Q 121 109 115 107"
            fill="none"
            stroke="#232023"
            strokeWidth="15"
            strokeLinecap="round"
          />
          <path d="M 103 106 L 117 106 L 114 96 Z" fill="#e98791" />
          <path d="M 105 104 L 116 104 L 114 100 L 104 101 Z" fill="#fff3e5" />
          <circle cx="112" cy="97" r="3" fill="#c93450" />
          <ellipse cx="116" cy="108" rx="9" ry="7" fill="#232023" />
        </g>

        {/* Panda points toward the cabinet as a gentle clue. */}
        <g className="cabinet-point-arm" aria-hidden="true">
          <path
            d="M 145 137 Q 162 124 174 112"
            fill="none"
            stroke="#232023"
            strokeWidth="16"
            strokeLinecap="round"
          />
          <path
            d="M 170 113 L 191 103"
            fill="none"
            stroke="#232023"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <ellipse cx="173" cy="111" rx="10" ry="8" fill="#232023" transform="rotate(-28 173 111)" />
        </g>
      </svg>
    </div>
  );
}