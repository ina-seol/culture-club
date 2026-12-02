// node --test 보고서: 실패한 시험을 GitHub Actions 주석(::error)으로 남겨, 로그인 없이도 어떤 시험이 깨졌는지 보이게 합니다.
export default async function* ghAnnotations(source) {
  for await (const ev of source) {
    if (ev.type === 'test:fail') {
      const err = ev.data.details?.error;
      const msg = String(err?.cause?.message ?? err?.message ?? 'failed').replace(/\r?\n/g, ' ').slice(0, 400);
      yield `::error title=${ev.data.name.replace(/[:,\r\n]/g, ' ')}::${msg}\n`;
    }
  }
}
