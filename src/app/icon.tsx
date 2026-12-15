import { ImageResponse } from 'next/og';

export const size = { width: 512, height: 512 };
export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #17152b 0%, #090a0f 100%)',
          borderRadius: '112px',
          border: '6px solid rgba(139, 92, 246, 0.35)',
        }}
      >
        <div style={{ fontSize: 180, color: '#c4b5fd', display: 'flex' }}>☾</div>
        <div
          style={{
            marginTop: 12,
            fontSize: 38,
            fontWeight: 800,
            letterSpacing: '0.18em',
            color: '#f4f4f5',
            display: 'flex',
          }}
        >
          MV
        </div>
      </div>
    ),
    { ...size }
  );
}