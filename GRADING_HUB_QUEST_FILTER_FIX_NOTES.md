# Grading Hub Quest Filter Fix

## Problem
Every quest's "Submissions" button navigated to the same subject-wide Grading Hub URL. The Grading Hub therefore showed the first pending submission for the subject, even when the professor clicked the button on a different quest.

## Fix
- Each quest's "Submissions" button now passes that quest's exact database ID as `?questId=<uuid>`.
- The Grading Hub reads that ID and filters the fetched subject submissions by exact `quest_id` before displaying pending work.
- Opening the general Grading Hub (without `questId`) continues to show the subject-wide pending queue.

## Scope
Only the Professor Subject Quest list and Professor Grading Hub page were changed. No database migrations, submission records, grades, RLS policies, XP logic, or Adventure Mode files were changed.
