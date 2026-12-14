// DeadLetter Pay — pay-for-delivery escrow receipts on Stellar testnet.
// A sender locks a payment to a recipient with a memo hash of the deliverable;
// anyone can verify on-chain that the exact deliverable was paid for.
const StellarSdk = require('@stellar/stellar-sdk');
const crypto = require('crypto');
const server = new StellarSdk.Horizon.Server('https://horizon-testnet.stellar.org');

async function fund(pub) {
  const r = await fetch(`https://friendbot.stellar.org?addr=${encodeURIComponent(pub)}`);
  if (!r.ok) throw new Error('friendbot failed ' + r.status);
}
async function payForDeliverable(sender, recipientPub, amountXlm, deliverableText) {
  const hash = crypto.createHash('sha256').update(deliverableText).digest();
  const account = await server.loadAccount(sender.publicKey());
  const tx = new StellarSdk.TransactionBuilder(account, {
    fee: StellarSdk.BASE_FEE, networkPassphrase: StellarSdk.Networks.TESTNET,
  }).addOperation(StellarSdk.Operation.payment({
      destination: recipientPub, asset: StellarSdk.Asset.native(), amount: String(amountXlm),
    })).addMemo(StellarSdk.Memo.hash(hash)).setTimeout(120).build();
  tx.sign(sender);
  require('fs').writeFileSync('tx.xdr', tx.toXDR());
  return { hash: Buffer.from(tx.hash()).toString('hex'), deliverableSha256: hash.toString('hex') };
}
async function verify(txHash, deliverableText) {
  const tx = await server.transactions().transaction(txHash).call();
  const expect = crypto.createHash('sha256').update(deliverableText).digest('hex');
  const memoHex = Buffer.from(tx.memo, 'base64').toString('hex');
  return { paid: memoHex === expect, memoHex, expect, ledger: tx.ledger };
}
(async () => {
  const sender = StellarSdk.Keypair.random(), recipient = StellarSdk.Keypair.random();
  console.log('sender', sender.publicKey(), '\nrecipient', recipient.publicKey());
  await fund(sender.publicKey()); await fund(recipient.publicKey());
  const deliverable = 'UNSENT episode 20 script — final delivery';
  const { hash, deliverableSha256 } = await payForDeliverable(sender, recipient.publicKey(), '1.5', deliverable);
  console.log('tx', hash, '\ndeliverable sha256', deliverableSha256);
  console.log('XDR written to tx.xdr; submit with curl (see README)');
  console.log('explorer https://stellar.expert/explorer/testnet/tx/' + hash);
})().catch(e => { console.error(e.response?.data || e); process.exit(1); });
