import { readAccount, verifyPurchase } from "@/lib/play-verify";

export const maxDuration = 45;

const fail = (status: number, message: string) => Response.json({ message }, { status });

// { check: true } 는 결제를 받을 준비가 됐는지만 묻는다. 준비 전에는 앱이 결제창을 띄우지 않는다.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const account = readAccount(process.env.GOOGLE_PLAY_SERVICE_ACCOUNT);
  if (body?.check === true) return Response.json({ ready: account !== null });
  const token = body?.token;
  if (typeof token !== "string" || !token || token.length > 1000) return fail(400, "구매 정보가 올바르지 않습니다.");
  if (!account) return fail(503, "아직 결제를 받을 준비가 되지 않았습니다.");
  try {
    return Response.json({ state: await verifyPurchase(token, account) });
  } catch (error) {
    console.log(`[${new Date().toISOString()}] purchase 오류: ${(error as Error).message}`); // 구매 번호는 남기지 않는다
    return fail(502, "구매를 확인하지 못했습니다. 잠시 후 구매 복원을 눌러 주세요.");
  }
}
