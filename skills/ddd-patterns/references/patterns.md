# Pattern guide

Use the question to test the fit of a named pattern. Seek evidence from a real operation.

| Pattern | Question |
| --- | --- |
| abstract core | Which invariant survives if supporting details are removed? |
| aggregate | Which state must change atomically under one root? |
| analysis patterns | Which assumptions of the borrowed model hold here? |
| anticorruption layer | Where does an upstream term acquire local meaning? |
| application services | Which use case coordinates transactions without owning business rules? |
| assertions | What enforces the precondition and postcondition? |
| associations | Which navigation direction is needed by a real operation? |
| big ball of mud | Where can a stable interface contain tangled legacy logic? |
| bounded context | Within which boundary does each term have one meaning? |
| bounded context integration | How does a changed contract reach downstream consumers? |
| closure of operations | Can the result participate in the same operation again? |
| cohesive mechanism | Which calculation can be isolated without hiding a domain decision? |
| composite domain | How do distinct models contribute to one business outcome? |
| conceptual contours | Does each split follow a real change in responsibility? |
| conformist | What is lost by accepting upstream semantics unchanged? |
| context map | Which team influences each dependency and in which direction? |
| continuous integration | What feedback exposes incompatible model changes early? |
| core domain | Which capability differentiates this business? |
| CQRS | How stale may the read model become after a write? |
| customer supplier | How are downstream needs negotiated and tested? |
| domain events | Which committed fact matters to another participant? |
| domain service | Which stateless business decision lacks a natural entity owner? |
| domain vision statement | What distinguishes this capability from commodity work? |
| entity | What identity persists when attributes change? |
| event driven architecture | How do consumers handle duplicate and out-of-order delivery? |
| event sourcing | Can the event history reconstruct state across schema versions? |
| evolving order | Which repeated integration conflict warrants revising the structure? |
| factory | Where are creation invariants enforced for every construction path? |
| generic subdomain | Can a standard solution meet the requirement? |
| hands on modelers | How do model authors discover implementation friction? |
| hexagonal architecture | Can a second adapter exercise the same application port? |
| highlighted core | How can maintainers locate the differentiating rules? |
| intention revealing interfaces | Does the operation name convey its effect in business language? |
| knowledge crunching | Which expert example disproves the current rule? |
| knowledge level | Which rules describe other rules and how are they validated? |
| layered architecture | Which dependency would leak infrastructure into the domain? |
| long running processes | Where are progress, timeout and compensation recorded? |
| making implicit concepts explicit | Which repeated conditional deserves a domain name? |
| model driven design | Which code behavior contradicts the model? |
| module | Which concepts change together and belong together? |
| open host service | What stable protocol can serve multiple consumers? |
| partnership | How do both teams coordinate a breaking change? |
| pluggable component framework | Which extension contract permits safe substitution? |
| policy strategy | Which interchangeable business rule varies independently? |
| published language | Who maintains the exchanged vocabulary and version policy? |
| refactoring toward deeper insight | Which new example justifies replacing the current model? |
| repository | Can callers retrieve roots without bypassing their invariants? |
| responsibility layers | Which responsibility depends on a slower-changing one? |
| REST architecture | Which resource transitions and retry semantics are public? |
| segregated core | Which supporting work distracts from the core model? |
| separate ways | Is duplicate work cheaper than sustaining integration? |
| service oriented architecture | Which business capability can evolve behind its own service contract? |
| shared kernel | Which small shared model requires joint change approval? |
| side effect free functions | Can the calculation run twice without observable mutation? |
| smart UI anti pattern | Would simple form logic suffice and when would that stop working? |
| specification | Which business predicate can be reused without duplicating policy? |
| standalone classes | Which dependency can a concept shed while retaining meaning? |
| subdomains | Which capabilities have distinct business value? |
| supple design | Can a new rule be expressed without scattered changes? |
| system metaphor | Where does the analogy cease to predict behavior? |
| ubiquitous language | Which conflicting term needs an example from each team? |
| value object | Do equal attributes make instances interchangeable? |
