import {
  ELLIE_BANDS,
  YOUMI_BANDS,
  pickWeightedKind,
} from '../src/questions/curriculum.ts';
import { generateEllieKind } from '../src/questions/ellie.ts';
import { generateYoumiKind } from '../src/questions/youmi.ts';

function sample(bands, label, gen) {
  console.log(`\n## ${label}`);
  for (const band of bands) {
    const kind = pickWeightedKind(band);
    const q = gen(band, kind, { level: band.minLevel }, 4);
    console.log(
      `- **${band.label}** (${kind}): ${q.prompt} → **${q.correctAnswer}** [${q.choices.join(', ')}]`,
    );
  }
}

sample(YOUMI_BANDS, 'Youmi', generateYoumiKind);
sample(ELLIE_BANDS, 'Ellie', generateEllieKind);