"use strict";
const RapMatch = (() => {
  function isAnswer(value) { return Number.isInteger(value) && value >= 0 && value < 4; }
  function gap(a, b) {
    const delta = a.map((value, i) => Math.abs(Math.round(10 * (value - b[i]))));
    return {distance: delta.reduce((s, n) => s + n * n, 0), maxGap: Math.max(...delta)};
  }
  function rank(results) {
    return results.sort((a, b) => a.distance - b.distance || a.maxGap - b.maxGap || a.card.id - b.card.id);
  }
  function match(answers, data) {
    if (answers.length !== data.questions.length || !Array.from(answers).every(isAnswer)) throw Error("还有题目没回答。");
    const sums = data.axes.map(() => 0);
    const counts = data.axes.map(() => 0);
    let jokes = 0;
    data.questions.forEach((q,i) => {
      sums[q.axis] += q.scores[answers[i]];
      sums[q.axis2] += q.extra[answers[i]];
      counts[q.axis]++;
      counts[q.axis2]++;
      if (q.mark === answers[i]) jokes++;
    });
    const scores = sums.map((sum, i) => Math.round(200 * sum / counts[i]) / 100);
    const metrics = [...scores, jokes];
    const eligible = data.cards.filter(c => c.gates.every(([axis,op,value]) =>
      op === ">=" ? metrics[axis] >= value : metrics[axis] <= value));
    const ranked = rank(eligible.map(card => ({card, ...gap(scores,card.targets)})));
    return {first:ranked[0].card, second:ranked[1].card, scores, jokes};
  }
  function evidence(answers, data, card, other, excluded = []) {
    return data.questions.map((q,i) => {
      const choice=answers[i];
      const observations=[[q.axis,2*q.scores[choice]],[q.axis2,2*q.extra[choice]]];
      let signal=0;
      for(const [axis,value] of observations) {
        const distance=Math.abs(10*value-Math.round(10*card.targets[axis]));
        const alternate=Math.abs(10*value-Math.round(10*other.targets[axis]));
        signal+=100*alternate-132*distance;
      }
      return {question:q,option:q.options[choice],signal};
    }).filter(row=>!excluded.includes(row.question.num))
      .sort((a,b)=>b.signal-a.signal || a.question.num-b.question.num);
  }
  function neighbor(card, cards) {
    return rank(cards.filter(c => c.id !== card.id).map(c => ({card:c, ...gap(card.targets,c.targets)})))[0].card;
  }
  return {isAnswer,match,neighbor,evidence};
})();
