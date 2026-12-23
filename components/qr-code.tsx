import qrcode from "qrcode-generator";

const QUIET = 4; // QR 둘레에 꼭 필요한 흰 여백

// 외부 서비스에 주소를 보내지 않고 브라우저에서 직접 그린다
export function QrCode({ url }: { url: string }) {
  const qr = qrcode(0, "M");
  qr.addData(url);
  qr.make();
  const count = qr.getModuleCount();
  let d = "";
  for (let y = 0; y < count; y++) for (let x = 0; x < count; x++) if (qr.isDark(y, x)) d += `M${x + QUIET} ${y + QUIET}h1v1h-1z`;
  const size = count + QUIET * 2;
  return (
    <svg className="qr" viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${url} 로 연결되는 QR 코드`} shapeRendering="crispEdges">
      <path d={`M0 0h${size}v${size}H0z`} fill="#fff" />
      <path d={d} fill="#000" />
    </svg>
  );
}
