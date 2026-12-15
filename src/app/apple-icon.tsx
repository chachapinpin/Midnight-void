import { ImageResponse } from 'next/og';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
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
        }}
      >
        <div style={{ fontSize: 72, color: '#c4b5fd', display: 'flex' }}>☾</div>
        <div
          style={{
            marginTop: 4,
            fontSize: 15,
            fontWeight: 800,
            letterSpacing: '0.16em',
            color: '#f4f4f5',
            display: 'flex',
          }}
        >
          MIDNIGHT
        </div>
      </div>
    ),
    { ...size }
  );
}