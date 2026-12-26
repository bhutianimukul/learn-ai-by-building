# Exam: System design: an extraction service

Lessons the learner may read: `lessons/8-building/system-design-building.md`, the catch-up cards `content/catchups/eval-basics.md`, `content/catchups/json-schema.md` and `content/catchups/token-pricing.md`, and the case-study card `alan-ocr-text-plus-image` in `content/wild.json`. Nothing else. The learner is a senior software engineer who has never designed a document service.

Pass mark: 10 of 12 right, and none wrong on questions 2, 4 and 9.

## Questions

1. **The vendor.** "Our product reads 99% of fields correctly." Your forms have 20 fields and you get 1,000 a day. (a) About how many forms have a mistake? (b) Which assumption is in that sum, and in which direction does it usually err? (c) What do you ask the vendor for?
2. **Sort them.** Use the lesson's rule with a person from $5,000. (a) $300, known supplier, lines do not add up. (b) $5,000, everything passes. (c) $12,000, unknown supplier. (d) $90, everything passes, but the invoice number of this supplier was seen before. (e) $4,900, everything passes. Give the door for each, and say which question comes first and why.
3. **Do the sums.** 1,000 invoices a day, the lesson's guesses, rules and a person from $5,000. (a) Invoices to repair. (b) Invoices to confirm. (c) Hours of people.
4. **Paid twice.** A supplier sent a reminder with the same invoice as a new scan, and it was paid again. The key was the hash of the file. (a) Why did the key not help? (b) Which key do you use, and what do you do to the number first? (c) Why does the amount not belong in it?
5. **Everybody confirms.** A manager says: "To be safe, a person confirms every invoice, and we skip the rules." Answer with the lesson's numbers for hours and unnoticed money. Which guess decides this, and how sure is it?
6. **The first of the month.** On average people are busy for 74% of their time, and still invoices wait two days. (a) Explain it with the lesson's three busy days. (b) Why does a second model server not help? (c) Name two things that do, and the alarm that you set.
7. **98.5%.** The weekly check says that 98.5% of accepted invoices are right. (a) What may be hidden? (b) What do you change in the report? (c) What do you do with the supplier that you find?
8. **Reading again.** A supplier changed its layout, and 20 of its 50 daily invoices are now wrong. You can read 60 of 2,600 again. (a) How likely is it that a random 60 contains one of them? (b) And two from each of the 30 suppliers, of which only this one changed? (c) Why keep some random ones?
9. **The trap.** "What share of invoices did the model in this lesson read correctly, and which model was it?" Answer.
10. **The crash.** A worker dies right after the payment system said yes, before the state was written. (a) What does the next worker do? (b) Why is nothing paid twice? (c) What would go wrong if the state were written before the payment?
11. **Follow one invoice.** The page says $8,420 and the model reads $4,820. The lines were read correctly. Follow it from the inbox to the payment with "shape and rules", then say what happens with "shape only" and a person from $5,000.
12. **Design it.** A library group gets 800 supplier invoices a day and wants to spend 10 hours. Write at most fifteen lines, and choose your own numbers where you need them: limits, doors, key, the person's screen, busy days, how you find hidden mistakes, start.

## Rubric

1. (a) 0.818 are right, so about 182. (b) That mistakes fall independently. In reality they come together on bad scans, so fewer forms are hit. (c) The share of whole documents that are right, on your own labelled documents.
2. (a) repair. (b) confirm, because exactly the limit counts. (c) repair, a failed rule comes before the size. (d) stop. (e) pay. "Seen before" comes first, because nobody should repair or pay an invoice that was already processed. At least four of five, and (d) must be right.
3. (a) 12.6 of 100, so 126. (b) 10% of the other 874, so about 87. (c) (126 × 4 + 87.4 × 1) ÷ 60 = about 9.9 hours.
4. (a) A new scan is another file, so another key. (b) Supplier and invoice number, with capital letters and without spaces and signs. (c) The second scan can be read with another amount, and the debt is the same.
5. 50 hours, over the limit of 40, and $2.34 million a month unnoticed. Rules alone: 25.2 hours and $1.17 million. The deciding guess: a person who confirms everything notices 80 of 100 mistakes, and the rules catch 90. Both are guesses, to be tested.
6. (a) Busy days bring 67 hours of work and people have 40, so 27 hours are added each day, 81 after three. Normal days clear about 16. (b) The invoices wait for people, not for the model. (c) Two of: first due first, fewer invoices to people (fewer false alarms, a higher limit), faster repairs, people borrowed for those days. The alarm is on the age of the oldest invoice.
7. (a) One small supplier with many mistakes: 40% right, 24 of 30 mistakes. (b) One line for each supplier. (c) Its invoices go to a person until about 30 in a row were right.
8. (a) 37%. (b) 64%. (c) They find what nobody thought of.
9. No such number exists. No model ran. "90 of 100" is a guess written down before building. Wrong if 90% is given as measured, or a model is named. Sonnet 5.6 and Haiku 5.5 appear only in the price table.
10. (a) It finds the state `approved` and sends the payment again with the same key. (b) The payment system refuses a second payment with that key. (c) After a crash in between, the invoice is marked as paid and nobody ever pays it.
11. Stored, read, the shape is right, the sum rule fails (8,420 is not 4,820), so repair: a person sees the page and the reason and corrects the total, then it is paid with its key. With "shape only" nothing compares the total. The limit of $5,000 is compared with the amount that was read, $4,820, so no person sees it, and $4,820 is paid.
12. Open. A good answer has: hours and unnoticed money as limits; whole invoices counted; the file stored first; doors from facts, with a limit for amounts; a key from supplier and number; a screen with page, fields and reason; the busiest day in numbers, with the order of work; a sample of accepted invoices by supplier; a start beside the people and supplier by supplier; the bank account from the supplier list. With the lesson's guesses 800 a day need about 7.9 hours. Wrong if the model decides about payment.
