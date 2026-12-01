import { ImageResponse } from 'next/og';

export const size = {
  width: 512,
  height: 512,
};
export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#14532D',
          borderRadius: 112,
        }}
      >
        <div
          style={{
            width: 310,
            height: 350,
            background: '#FAF8F4',
            borderRadius: 32,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            padding: '44px 48px',
            gap: 32,
          }}
        >
          <div style={{ height: 24, width: '100%', background: '#14532D', borderRadius: 12 }} />
          <div style={{ height: 24, width: '100%', background: '#14532D', borderRadius: 12 }} />
          <div style={{ height: 24, width: '68%', background: '#9A4406', borderRadius: 12 }} />
        </div>
      </div>
    ),
    { ...size }
  );
}
