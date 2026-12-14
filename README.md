# DeadLetter Pay
Pay-for-delivery receipts on Stellar: a sender pays a creator in XLM with the
SHA-256 hash of the exact deliverable as the transaction memo hash. Anyone can
verify on-chain that this deliverable — byte for byte — was paid for, with no
platform, account, or trusted intermediary. Built for agent/creator micro-payments
where "did they pay for the final version?" is the whole dispute.

## Run (Stellar testnet, $0)
npm install
node index.js
# Creates + friendbot-funds two testnet accounts, builds a signed payment with
# memo hash = sha256(deliverable), writes tx.xdr, prints accounts + hashes.
# Submit: curl -X POST https://horizon-testnet.stellar.org/transactions --data-urlencode "tx=$(cat tx.xdr)"
# (In the build sandbox, outbound POST to Horizon was blocked; friendbot funding
# and account loading worked. On a normal network submitTransaction can be used
# directly — see payForDeliverable in index.js.)
# Verify: fetch the tx from Horizon and compare memo (base64->hex) to sha256(deliverable).

## How it works
- Operation.payment (native XLM) + Memo.hash(sha256(deliverable))
- verify(txHash, deliverableText) recomputes the hash and compares to on-chain memo
- Testnet = free; mainnet = same code, Networks.PUBLIC + horizon.stellar.org

License: MIT
