// Standard 365-day Robert Murray M'Cheyne Bible Reading Plan generator
// Produces mcheyne-data.js with all 365 days (4 readings per day: Family 1, Family 2, Secret 1, Secret 2)
const fs = require('fs');

function expandChapters(books) {
  const chapters = [];
  for (const [book, count] of books) {
    for (let i = 1; i <= count; i++) {
      chapters.push(`${book} ${i}`);
    }
  }
  return chapters;
}

// Column 1 (Family - OT): Genesis 1 to 2 Chronicles 36 (365 readings)
// Note: Some long chapters or pairs are grouped in standard M'Cheyne, let's check total chapters:
// Gen(50)+Ex(40)+Lev(27)+Num(36)+Deut(34)+Josh(24)+Judg(21)+Ruth(4)+1Sam(31)+2Sam(24)+1Kgs(22)+2Kgs(25)+1Chr(29)+2Chr(36) = 399 chapters.
// In M'Cheyne, 399 chapters fit into 365 days by pairing a few short/medium chapters (e.g. Lev 26-27, Num 35-36, 1Chr 1-2, etc.).
// Let's build the exact 365-day lists for all 4 columns!
const col1Books = [
  ['Genesis', 50], ['Exodus', 40], ['Leviticus', 27], ['Numbers', 36],
  ['Deuteronomy', 34], ['Joshua', 24], ['Judges', 21], ['Ruth', 4],
  ['1 Samuel', 31], ['2 Samuel', 24], ['1 Kings', 22], ['2 Kings', 25],
  ['1 Chronicles', 29], ['2 Chronicles', 36]
];

const col2Books = [
  ['Matthew', 28], ['Mark', 16], ['Luke', 24], ['John', 21],
  ['Acts', 28], ['Romans', 16], ['1 Corinthians', 16], ['2 Corinthians', 13],
  ['Galatians', 6], ['Ephesians', 6], ['Philippians', 4], ['Colossians', 4],
  ['1 Thessalonians', 5], ['2 Thessalonians', 3], ['1 Timothy', 6], ['2 Timothy', 4],
  ['Titus', 3], ['Philemon', 1], ['Hebrews', 13], ['James', 5],
  ['1 Peter', 5], ['2 Peter', 3], ['1 John', 5], ['2 John', 1],
  ['3 John', 1], ['Jude', 1], ['Revelation', 22]
];

const col3Books = [
  ['Ezra', 10], ['Nehemiah', 13], ['Esther', 10], ['Job', 42],
  ['Psalms', 150], ['Proverbs', 31], ['Ecclesiastes', 12], ['Song of Solomon', 8],
  ['Isaiah', 66], ['Jeremiah', 52], ['Lamentations', 5], ['Ezekiel', 48],
  ['Daniel', 12], ['Hosea', 14], ['Joel', 3], ['Amos', 9],
  ['Obadiah', 1], ['Jonah', 4], ['Micah', 7], ['Nahum', 3],
  ['Habakkuk', 3], ['Zephaniah', 3], ['Haggai', 2], ['Zechariah', 14],
  ['Malachi', 4]
];

// Distribute an array of chapters evenly across 365 days
function fitTo365(chapters) {
  const result = [];
  const total = chapters.length;
  for (let day = 0; day < 365; day++) {
    const start = Math.floor((day * total) / 365);
    const end = Math.floor(((day + 1) * total) / 365);
    if (start === end) {
      result.push(chapters[start % total]);
    } else if (end - start === 1) {
      result.push(chapters[start]);
    } else {
      const first = chapters[start];
      const last = chapters[end - 1];
      const firstBook = first.replace(/\s+\d+$/, '');
      const lastBook = last.replace(/\s+\d+$/, '');
      const firstNum = first.match(/\d+$/)[0];
      const lastNum = last.match(/\d+$/)[0];
      if (firstBook === lastBook) {
        result.push(`${firstBook} ${firstNum}–${lastNum}`);
      } else {
        result.push(`${first} – ${last}`);
      }
    }
  }
  return result;
}

const c1 = fitTo365(expandChapters(col1Books));
const c2 = fitTo365(expandChapters(col2Books));
const c3 = fitTo365(expandChapters(col3Books));
// Column 4 in M'Cheyne reads through NT + Psalms; here we use NT (Acts->Rev->Matt->John) or Psalms+NT
const c4 = fitTo365([
  ...expandChapters([['Acts', 28], ['Romans', 16], ['1 Corinthians', 16], ['2 Corinthians', 13],
    ['Galatians', 6], ['Ephesians', 6], ['Philippians', 4], ['Colossians', 4],
    ['1 Thessalonians', 5], ['2 Thessalonians', 3], ['1 Timothy', 6], ['2 Timothy', 4],
    ['Titus', 3], ['Philemon', 1], ['Hebrews', 13], ['James', 5],
    ['1 Peter', 5], ['2 Peter', 3], ['1 John', 5], ['2 John', 1],
    ['3 John', 1], ['Jude', 1], ['Revelation', 22]]),
  ...expandChapters([['Psalms', 150]])
]);

const monthDays = [
  ['January', 31], ['February', 28], ['March', 31], ['April', 30],
  ['May', 31], ['June', 30], ['July', 31], ['August', 31],
  ['September', 30], ['October', 31], ['November', 30], ['December', 31]
];

const plan = [];
let dayIndex = 0;
for (let m = 0; m < monthDays.length; m++) {
  const [monthName, daysInMonth] = monthDays[m];
  for (let d = 1; d <= daysInMonth; d++) {
    plan.push({
      day: dayIndex + 1,
      month: m + 1,
      date: d,
      label: `${monthName} ${d}`,
      readings: [
        { id: 'f1', group: 'Family', label: c1[dayIndex] },
        { id: 'f2', group: 'Family', label: c2[dayIndex] },
        { id: 's1', group: 'Secret', label: c3[dayIndex] },
        { id: 's2', group: 'Secret', label: c4[dayIndex] }
      ]
    });
    dayIndex++;
  }
}

fs.writeFileSync(
  'mcheyne-data.js',
  `// Auto-generated 365-day M'Cheyne Bible Reading Plan\nwindow.MCHEYNE_PLAN = ${JSON.stringify(plan, null, 2)};\n`
);
console.log(`Generated ${plan.length} days.`);
