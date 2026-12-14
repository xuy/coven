# Data and methods

The studies cite the 20 works individually in Studies.md, with DOI links. Readings were selected to stress distinctions in a programming model. The field analyses draw on two public historical teaching datasets. The second dataset is a separate source of evidence rather than a twenty-first theory test.

## Data provenance

[David Schoch, networkdata, pinned commit](https://github.com/schochastics/networkdata/tree/521594049f725c3962c11496d5b0f48386ee84b2). See the [high-tech codebook](https://github.com/schochastics/networkdata/blob/521594049f725c3962c11496d5b0f48386ee84b2/man/ht_advice.Rd), [law advice codebook](https://github.com/schochastics/networkdata/blob/521594049f725c3962c11496d5b0f48386ee84b2/man/law_advice.Rd) and [law friendship codebook](https://github.com/schochastics/networkdata/blob/521594049f725c3962c11496d5b0f48386ee84b2/man/law_friends.Rd).

- David Krackhardt (1987), [Cognitive social structures](https://doi.org/10.1016/0378-8733(87)90009-8), cited in the high-tech archive. This version has self-reported directed nominations of advisers and friends, plus company reporting ties. It is not the full observer-by-sender-by-receiver array. 21 managers, 20 reporting edges, 190 advice nominations, 102 friendship nominations. Of 20 reporting edges, 19 also occur in advice. Of 190 advice nominations, 171 are outside the direct reporting relation. Overlap is descriptive. The two layers answer different questions.
- Emmanuel Lazega (2001), *The Collegial Phenomenon*, Oxford University Press. The codebook describes 71 attorneys in a northeastern US firm studied during 1988–1991. The directed advice question concerns professional advice over the past year. The friendship question concerns socializing outside work. There are 892 advice and 575 friendship nominations. The three offices replace the four departments for the transfer checks. These are structurally analogous groupings with different meanings.
- Edges run from the nominating actor to the named actor, or subordinate to supervisor. Actor numbers are the one-based archived row order. No row matching is done across firms. Only group codes and the analyzed ties are retained. Age, gender and other personal attributes are omitted. The manager CEO, row 7, has department code 0. Each ordered nomination counts once, even if reciprocal.
- Original R object SHA-256 values in order of extraction

      ht_reports   10624603f8863ec1069394d39473ece69e5f18b8ed31624a08dd42ccfa857f03
      ht_advice    55e4d439b80e634c9ca531f57152bb4809cf9bda82b9c50be6dabd0ddadde549
      ht_friends   dcad3b35f79a2a4fd92019475b88ee181eb479d188321304ecd49fdc4ad71c16
      law_advice   f0541e7f19a00addc58f49c92d5222234419d382847a651c3578a19e3d37725b
      law_friends  289e12cc9c5781ef2dbf8dede8b089fbded6cbfdb8a709bcd63af5467112b779

The 0.7 archive includes the managers extract and selected regression fixtures. The 0.2 transfer comparison is historical context only.

## Upstream package notice

networkdata declares MIT + file LICENSE. Copyright (c) 2019 David Schoch.

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
