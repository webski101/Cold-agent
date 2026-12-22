// Submits the poidh claim. Stops unless the bounty matches, is open, and the media resolves. Pass --send to write.
import fs from 'node:fs'; import { createPublicClient, createWalletClient, http, parseAbi, parseEventLogs, formatEther } from 'viem'; import { privateKeyToAccount } from 'viem/accounts'; import { base } from 'viem/chains'; import { name, description, LIVE } from './claim-text.mjs';
const P = '0x5555Fa783936C260f77385b4E153B9725feF1719', k = process.env.AGENT_WALLET_PK, account = privateKeyToAccount(k.startsWith('0x') ? k : '0x' + k), transport = http(process.env.BASE_RPC_URL || 'https://mainnet.base.org');
const abi = parseAbi(['function bounties(uint256) view returns (uint256 id,address issuer,string name,string description,uint256 amount,address claimer,uint256 createdAt,uint256 claimId)', 'function bountyCurrentVotingClaim(uint256) view returns (uint256)', 'function createClaim(uint256 bountyId,string name,string description,string uri)', 'event ClaimCreated(uint256 indexed id,address indexed issuer,uint256 indexed bountyId,address bountyIssuer,string title,string description,uint256 createdAt,string imageUri,uint256 round)']);
const pub = createPublicClient({ chain: base, transport }), page = await (await fetch('https://poidh.xyz/base/bounty/1626/data')).json(), id = BigInt(page.onChainId), b = await pub.readContract({ address: P, abi, functionName: 'bounties', args: [id] }), { uri, image } = JSON.parse(fs.readFileSync('evidence/claim.json', 'utf8'));
const must = (ok, m) => { console.log((ok ? 'ok   ' : 'STOP ') + m); if (!ok) process.exit(1); };
must(page.id === 1626 && b[2] === page.title && b[3] === page.description && b[1].toLowerCase() === page.issuer.toLowerCase(), `contract bounty ${id} is website bounty 1626`);
must(BigInt(b[5]) === 0n && page.acceptingClaims && await pub.readContract({ address: P, abi, functionName: 'bountyCurrentVotingClaim', args: [id] }) === 0n, 'bounty is open and no vote is running');
must(b[1].toLowerCase() !== account.address.toLowerCase(), 'claimant is not the issuer');
const m = await fetch(uri), meta = await m.json(), im = await fetch(image); must(m.ok && meta.image === image && meta.description === description && im.headers.get('content-type')?.startsWith('image/'), 'metadata and image resolve');
must((await fetch(LIVE)).ok, 'live site answers');
const { request } = await pub.simulateContract({ account, address: P, abi, functionName: 'createClaim', args: [id, name, description, uri] }); console.log('ok   simulation passed');
if (process.argv.includes('--send')) {
  const tx = await createWalletClient({ account, chain: base, transport }).writeContract(request); console.log('tx', tx);
  const r = await pub.waitForTransactionReceipt({ hash: tx, timeout: 60000 }), e = parseEventLogs({ abi, logs: r.logs, eventName: 'ClaimCreated', strict: false })[0];
  const out = { tx, status: r.status, claim_onchain_id: String(e?.args.id ?? BigInt(r.logs.find(l => l.address.toLowerCase() === P.toLowerCase())?.topics[1] ?? 0)), fee_eth: formatEther(r.gasUsed * r.effectiveGasPrice + (r.l1Fee ?? 0n)), uri, image };
  fs.writeFileSync('evidence/claim.json', JSON.stringify(out, null, 1) + '\n'); console.log(JSON.stringify(out, null, 1)); if (r.status !== 'success') process.exit(1);
}
