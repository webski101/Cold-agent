// Sends a 0-ETH Base transaction to the agent's own wallet with the latest chain hash as calldata.
import fs from 'node:fs'; import { createPublicClient, createWalletClient, http, formatEther } from 'viem'; import { privateKeyToAccount } from 'viem/accounts'; import { base } from 'viem/chains';
const last = JSON.parse(fs.readFileSync('evidence/steps.jsonl', 'utf8').trim().split('\n').at(-1)), k = process.env.AGENT_WALLET_PK, account = privateKeyToAccount(k.startsWith('0x') ? k : '0x' + k);
const transport = http(process.env.BASE_RPC_URL || 'https://mainnet.base.org'), pub = createPublicClient({ chain: base, transport }), w = createWalletClient({ account, chain: base, transport });
if (await pub.getChainId() !== 8453) throw new Error('not Base');
const tx = await w.sendTransaction({ to: account.address, value: 0n, data: '0x' + last.hash });
const r = await pub.waitForTransactionReceipt({ hash: tx, timeout: 60000 }), b = await pub.getBlock({ blockNumber: r.blockNumber });
const out = { step: last.id, hash: last.hash, tx, block: String(r.blockNumber), address: account.address, fee_eth: formatEther(r.gasUsed * r.effectiveGasPrice + (r.l1Fee ?? 0n)), time: new Date(Number(b.timestamp) * 1000).toISOString() };
if (r.status !== 'success') throw new Error('reverted ' + tx);
fs.writeFileSync('evidence/anchor.json', JSON.stringify(out, null, 1) + '\n'); console.log(JSON.stringify(out, null, 1));
