"use client";

import Link from "next/link";
import { Loading } from "@/components/loading";
import { latestDreams } from "@/lib/dreams";
import { formatDate, formatDateTime, pregnancyAge, todayInKorea } from "@/lib/pregnancy";
import { usePremium } from "@/lib/premium";
import { useData } from "@/lib/store";

export default function ReportPage() {
  const data = useData();
  const premium = usePremium();
  if (!data) return <Loading />;
  if (!premium) {
    return (
      <>
        <h1>기록 PDF</h1>
        <section className="card">
          <p>검진, 일정, 태몽을 한 문서로 모아 PDF로 저장하거나 인쇄하는 프리미엄 기능입니다.</p>
          <Link href="/premium" className="primary">프리미엄 보기</Link>
        </section>
      </>
    );
  }

  const { profile, checkups, appointments, dreams } = data;
  const today = todayInKorea();
  const age = profile && pregnancyAge(profile.dueDate, today);
  return (
    <>
      <div className="no-print">
        <h1>기록 PDF</h1>
        <p>버튼을 누른 뒤 프린터에서 <b>PDF로 저장</b>을 고르세요.</p>
        <p><button type="button" onClick={() => window.print()}>PDF로 저장 또는 인쇄</button></p>
      </div>
      <section className="card report">
        <h2>{profile?.babyName ? `${profile.babyName}의 산모수첩` : "산모수첩"}</h2>
        <p>
          만든 날 {formatDate(today)}
          {profile && <><br />출산 예정일 {formatDate(profile.dueDate)}{age && ` · 임신 ${age.weeks}주 ${age.days}일`}</>}
        </p>
        <h3>검진 기록</h3>
        {checkups.length === 0 ? <p>기록이 없습니다.</p> : (
          <table>
            <thead><tr><th>날짜</th><th>체중(kg)</th><th>혈압</th><th>메모</th></tr></thead>
            <tbody>
              {checkups.toSorted((a, b) => a.date.localeCompare(b.date)).map((c) => (
                <tr key={c.id}>
                  <td>{formatDate(c.date)}</td><td>{c.weightKg ?? "-"}</td>
                  <td>{c.systolic === null ? "-" : `${c.systolic}/${c.diastolic}`}</td><td>{c.memo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <h3>일정</h3>
        {appointments.length === 0 ? <p>일정이 없습니다.</p> : (
          <ul>{appointments.toSorted((a, b) => a.dateTime.localeCompare(b.dateTime)).map((a) => (
            <li key={a.id}>{formatDateTime(a.dateTime)} · {a.title}{a.hospital && ` · ${a.hospital}`}{a.booking === "pending" && " (예약 전)"}</li>
          ))}</ul>
        )}
        <h3>태몽</h3>
        {dreams.length === 0 ? <p>기록이 없습니다.</p> : (
          <ul>{latestDreams(dreams).map((d) => <li key={d.id}>{d.story}{d.dreamer && ` (${d.dreamer})`}</li>)}</ul>
        )}
        <p className="muted">직접 적은 기록을 모은 문서이며 의료기관이 발급한 문서가 아닙니다.</p>
      </section>
    </>
  );
}
