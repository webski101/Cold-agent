// Read-only: compare the poidh page data with the Base contract. No key needed.
import { createPublicClient, http, parseAbi } from 'viem'; import { base } from 'viem/chains';
const P = '0x5555Fa783936C260f77385b4E153B9725feF1719';
const c = createPublicClient({ chain: base, transport: http(process.env.BASE_RPC_URL || 'https://mainnet.base.org') });
const abi = parseAbi(['function bounties(uint256) view returns (uint256 id,address issuer,string name,string description,uint256 amount,address claimer,uint256 createdAt,uint256 claimId)', 'function bountyCurrentVotingClaim(uint256) view returns (uint256)']);
const page = await (await fetch('https://poidh.xyz/base/bounty/1626/data')).json();
console.log('page:     id', page.id, '| onChainId', page.onChainId, '| status', page.status, '| acceptingClaims', page.acceptingClaims);
try { await c.readContract({ address: P, abi, functionName: 'bounties', args: [1626n] }); console.log('contract: bounties(1626) exists'); } catch { console.log('contract: bounties(1626) reverts, so 1626 is only the website id'); }
const b = await c.readContract({ address: P, abi, functionName: 'bounties', args: [BigInt(page.onChainId)] });
console.log(`contract: bounties(${page.onChainId}) "${b[2]}" | issuer match ${b[1].toLowerCase() === page.issuer.toLowerCase()} | title match ${b[2] === page.title} | description match ${b[3] === page.description} | claimer ${b[5]}`);
console.log('open:', b[5] === '0x0000000000000000000000000000000000000000', '| vote in progress:', (await c.readContract({ address: P, abi, functionName: 'bountyCurrentVotingClaim', args: [BigInt(page.onChainId)] })) !== 0n);
