-- Anyone can buy this report, so it must not say it is for new members. Text an admin has edited is kept.
UPDATE "add_ons" SET "note" = 'One report, paid once' WHERE "id" = 'deep-dive' AND "note" = 'One-time report for new members';
