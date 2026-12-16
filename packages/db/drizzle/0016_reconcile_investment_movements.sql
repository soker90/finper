-- Reconcile non-computable movements linked to investment operations created before
-- the application started applying their cash impact to account balances.
UPDATE accounts
SET balance = ROUND(
  balance + COALESCE((
    SELECT SUM(
      CASE investment_transactions.type
        WHEN 'contribution' THEN -investment_transactions.amount
        WHEN 'capital_recovery' THEN investment_transactions.amount
        WHEN 'return_collected' THEN investment_transactions.amount
        ELSE 0
      END
    )
    FROM investment_transactions
    INNER JOIN transactions
      ON transactions.id = investment_transactions.transaction_id
    WHERE transactions.account_id = accounts.id
      AND transactions.user = accounts.user
      AND transactions.type = 'not_computable'
  ), 0),
  2
)
WHERE EXISTS (
  SELECT 1
  FROM investment_transactions
  INNER JOIN transactions
    ON transactions.id = investment_transactions.transaction_id
  WHERE transactions.account_id = accounts.id
    AND transactions.user = accounts.user
    AND transactions.type = 'not_computable'
    AND investment_transactions.type IN ('contribution', 'capital_recovery', 'return_collected')
);
