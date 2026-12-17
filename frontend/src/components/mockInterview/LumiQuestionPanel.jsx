
export default function LumiQuestionPanel({
  question,
  transcript,
  status,
}) {
  return (
    <section className="lumi-question-panel">
      <div className="lumi-heading">
        <div className="lumi-avatar">L</div>
        <div>
          <h3>Lumi</h3>
          <span>{status || "AI Interviewer"}</span>
        </div>
      </div>

      <div className="lumi-waveform" aria-label="Lumi audio activity">
        <span />
        <span />
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>

      <h2>{question || "Lumi is preparing your question..."}</h2>

      {transcript && (
        <div className="transcript">
          <p>{transcript}</p>
        </div>
      )}
    </section>
  );
}
