// The prologue: the first page a new reader sees. A short, complete lesson that shows how
// every chapter works (intuition → interaction → idea → prediction → code). Not a curriculum chapter.
export default {
  id: 'prologue',
  kicker: 'Prologue',
  title: 'The Art of Not Looking',
  dek: 'A short lesson on the idea that makes fast algorithms fast, and a first look at how this course teaches.',
  blocks: [
    { t: 'p', text: 'Imagine a phone book with a million names in alphabetical order, and you need one number. You could start on page one and read every name until you find it. Nobody does that.' },
    { t: 'p', text: 'Instead you open the book somewhere near the middle and land in the *M*s. You want *Davis*, so the whole back half of the book is now irrelevant. You never read a word of it, yet you know the name is not there. Then you do the same thing again with the half that is left.' },
    { t: 'note', text: 'A list kept in order, like the phone book, is a *sorted array*. [Arrays](#arrays) explains why storing things side by side in memory makes jumping to the middle instant.' },
    { t: 'p', text: 'That move, using what you just saw to rule out things you will never have to see, is the heart of most fast algorithms. Try it yourself before reading on.' },

    { t: 'h', id: 'try-it', text: 'Find the card' },
    { t: 'p', text: 'Below are 15 cards, face down, sorted from smallest to largest. Find the card holding the target number. Every card you turn over costs one look.' },
    { t: 'viz', id: 'find-game', state: { n: 15 }, wide: true },
    { t: 'p', text: 'If you turned over a card near the middle, you saw one card but learned about many. Because the cards are sorted, a single value tells you that every card on one side of it is too small, or too big.' },
    { t: 'callout', tone: 'note', title: 'The idea in one line', blocks: [{ t: 'p', text: 'Look at the middle of what is left, and throw away the half that cannot contain the answer.' }] },
    { t: 'p', text: 'This strategy is called **binary search**, and with 15 cards it never needs more than 4 looks: the first look leaves at most 7 cards, the second at most 3, the third at most 1, and the fourth settles it.' },

    { t: 'h', id: 'scale', text: 'Why it matters at scale' },
    { t: 'p', text: 'Saving a few looks out of 15 is pleasant. The real surprise is what happens as the list grows. Drag the slider.' },
    { t: 'viz', id: 'halving-scale', state: { exp: 6 }, wide: true },
    { t: 'note', text: 'Both bars share one scale. The halving bar is drawn at least 3 pixels wide so you can find it; at true scale, for a million items, it would be 50,000 times shorter than the other, far thinner than a pixel.' },
    { t: 'p', text: 'Doubling the list doubles the work of checking one by one, but it adds only *one* extra look for halving. Work that grows like $n$ versus work that grows like $log n$ is the difference between a program that finishes instantly and one that never finishes. Measuring that growth precisely is the subject of [Time Complexity](#time-complexity).' },
    { t: 'predict', prompt: 'You start with 1,024 cards and always look at the middle. Roughly how many cards are still possible after 3 looks that miss?', accept: ['128', '127'], numeric: true, placeholder: 'Number of cards', explain: 'Each look throws away about half: 1,024 → 512 → 256 → 128. The exact count can be one lower, because the card you looked at is ruled out too.' },
    { t: 'note', text: 'Predicting before you check is not a gimmick. Trying to recall or work out an answer is one of the most reliable ways to make it stick.' },

    { t: 'h', id: 'code', text: 'From idea to code' },
    { t: 'p', text: 'Here is the same strategy in Python. It keeps two positions, `lo` and `hi`, that fence in the part of the list where the target could still be, and looks at `mid`, halfway between them. Step through it, then try the missing target to see how it gives up.' },
    { t: 'viz', id: 'bs-stepper', wide: true },
    { t: 'note', text: '`//` divides and rounds down, so `(8 + 14) // 2` is `11`. That rounding is why `mid` is always a whole position.' },
    { t: 'p', text: 'Ten lines, and yet they hide real traps. Why `lo <= hi` and not `lo < hi`? Why `mid + 1` rather than `mid`? What happens with an empty list? Small slips here produce the classic bug: a search that loops forever or misses an item at the edge. [Linear and Binary Search](#binary-search) answers each question and proves the code correct with a *loop invariant*, so you never have to guess.' },

    { t: 'h', id: 'how', text: 'How this course works' },
    { t: 'p', text: 'Every chapter has the shape of this page. It starts with an intuition, then gives the full explanation: what the idea is, why it works, how it is built, and when *not* to use it. You step through the code, trace worked examples by hand, and practise at five levels, from first steps to interview level.' },
    { t: 'p', text: 'Reading is never counted as knowing. Each chapter ends with questions where every wrong answer explains itself, and you move on when you can answer them.' },
  ],
  next: 'intro-to-dsa',
};
