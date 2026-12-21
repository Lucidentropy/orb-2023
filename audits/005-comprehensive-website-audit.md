Clan Orb — Comprehensive website audit 005
December 19, 2026

Audit information	Details
Repository	S:\workspace\clanorb.com\clanorb
Branch	main
Current commit	143fd2f
Previous audit	004, December 10, 2026
Commits since previous audit	57
Committed changes reviewed	574 files, 58,706 additions, 2,168 deletions
Working tree	73 pending paths, including the new Orbital Velocity implementation
Files modified by this audit	None
I used your existing 
audit_instructions.md
 as the starting point, reviewed all four previous audits, and expanded the scope to include database architecture, performance, WebGL, shader implementation, deployment reliability, and recurring problems common in AI-generated code.

This is the complete report in chat. I have left your existing audit documents, source code, configuration, and database unchanged.

1. Executive summary
The website has a considerably better security foundation than I expected from a project developed this heavily with AI assistance. However, I would not give it an unconditional production security sign-off yet.

The authentication work documented in Audit 002 has materially improved the application. The current source contains sensible credential handling, parameterized database queries, server-side permissions, transactional account changes, and several protections against concurrent requests.

The biggest remaining concerns are concentrated in newer features, administrative operations, the legacy forum archive, Discord integration, and assumptions that previously held true when the application was smaller.

The graphics review also uncovered substantial performance opportunities. Some are large enough that I would address them before spending time optimizing individual shader instructions.

Overall assessment
These are qualitative engineering assessments. They are not standardized penetration-test scores.

Area	Assessment	Main concern
SQL injection prevention	Good	Some dynamic SQL and input validation deserve continued scrutiny
Password authentication	Good	Deployment settings and expensive-operation limits
Session management	Generally good	Privilege changes and sensitive account operations
Two-factor authentication	Generally good	Enrollment lifecycle and administrative resets
Administrative authorization	Needs attention	Privileged account management and viewer data exposure
Legacy forums	High priority	Private historical content and trusted HTML
Orbot / Discord	High priority	Role management, data collection and concurrency
Database architecture	Needs attention	Incomplete schema migrations and redundant storage
Database performance	Needs attention	Analytics, screenshots, gallery and historical queries
External API resilience	Mixed	Inconsistent stale-data and failure handling
Secrets management	Generally good	Build-time secrets and deployment practices
Deployment reliability	Needs attention	Single-machine dependency and recovery procedures
Valheim graphics	Good foundation	Expensive minimum quality and permanent animation stop
Tribes graphics	Needs optimization	Geometry, memory, unnecessary uploads and duplicate assets
Palia graphics	High priority	Mobile simulation workload and lifecycle handling
Orbital Velocity graphics	High priority	Extremely large rendering surfaces and unnecessary scene generation
Automated testing	Insufficient	Limited coverage relative to application complexity
The ten things I would address first
Priority	Finding	Recommended action
1	Historical private forum content	Confirm the intended publication policy and enforce it throughout the archive
2	Administrative account changes	Require additional authentication for sensitive administrative actions
3	Discord role assignment	Revalidate permissions whenever Orbot grants roles
4	Orbot diagnostic logging	Replace raw gateway data with explicitly selected diagnostic fields
5	Database schema reproducibility	Document and migrate every application-owned table and index
6	Steam screenshot synchronization	Reconcile removed content and eliminate redundant writes
7	Orbital Velocity rendering	Remove comparison objects from normal gameplay and cap rendering surfaces
8	Palia water simulation	Make simulation resolution adaptive and repair cleanup
9	Analytics database workload	Reduce redundant aggregation queries and establish retention
10	Deployment and recovery	Establish deterministic builds, rollback, backups and restart verification
2. Scope and verification
What I inspected
Component	Quantity
Svelte components	163
TypeScript and JavaScript source files	340
Distinct page route directories	61
Server page loaders	42
Server layout loaders	3
Endpoint files	37
Form actions	44
Server library files	88
SQL migrations	24
SQL tagged-template expressions	310
Static assets	2,057
Existing compiled client files	2,627
Tribes maps	36
Existing automated test files	2
The SQL count includes reusable SQL fragments as well as executable queries.

Verification performed
Check	Result
TypeScript and JavaScript syntax parsing	Passed
Svelte server compilation	All 163 components passed
Svelte client compilation	All 163 components passed
Isolated Svelte type checking	0 errors, 11 warnings
GTA weekly update regression assertions	Passed
Administrative permission simulations	476 decisions passed across 17 route identities
Missing-password timing comparison regression	Passed
Analytics path and safe redirect assertions	Passed
Forum SQLite aggregate inspection	Completed read-only
Pogotron seed duplication analysis	Completed
Static asset size and duplication analysis	Completed
Tribes rendering command simulation	All 36 maps completed
Valheim rendering command simulation	Completed
Orbital Velocity planetary rendering simulation	Completed
Palia simulation benchmarking	Completed
Direct PostgreSQL inspection	Blocked by environment network restrictions
Actual GPU timing	Unverified
Live production penetration testing	Not performed
The Svelte check used an isolated, in-memory configuration with Vite preprocessing disabled. The GTA test used an in-memory module loader to preserve your no-file-changes requirement.

I deliberately avoided starting the application normally because its startup process runs migrations, schedules background jobs, initializes analytics, and potentially connects Orbot.

Important limitation: I can evaluate your SQL, schema definitions, data access patterns, and local database exports. I cannot confirm the production PostgreSQL server's actual indexes, table sizes, permissions, query plans, or configuration from this environment.

The graphics command simulations executed your application rendering logic against an instrumented WebGL interface. This allowed me to count drawing work, allocations and uploaded bytes. They do not establish the actual frame rate on your graphics card.

3. Previous audit follow-up
Audit 001 — Login and account popup
Previous concern	Current status
Owner account deletion controls	Retained
Improved account popup feedback	Retained
Reduced-motion handling	Mostly retained
Repeated expandable-section markup	Still present
Profile autosave after closing	Still present and deserves additional attention
Preserving pending form input	Some remaining race conditions
The autosave behavior warrants promotion from a minor inconsistency to a potential data-integrity issue. Section 6 explains why.

Audit 002 — User control panel and authentication
This is the most important of your previous audits.

Previous concern	Current assessment
Administrative route identity	Corrected in inspected source
Passwordless-account authentication decision	Corrected and independently regression-tested
Credential-bearing analytics paths	Improved
Password reset transactions	Improved substantially
Provider linking and replacement	Improved substantially
Authenticator replay handling	Improved
Session revocation during account changes	Improved, with remaining exceptions
SMTP and production configuration	Requires deployment verification
Historical account exposure investigation	Unverified
I would preserve the security changes made here. Several apparently redundant database operations are intentional protections.

Audit 003 — Orbot
This report has become partially obsolete.

Orbot now has substantially more responsibility, including:

Discord interactions.
LFG groups and membership management.
Automatic role assignment.
Voice room management.
Persistent reaction and activity records.
Diagnostic recording.
Greeting messages.
The security and privacy assumptions from the earlier audit need to be reconsidered whenever these features change.

Audit 004 — Administrative viewer role
The fundamental permission separation remains effective in the inspected code.

The remaining concern is the amount of information a read-only administrator receives. Several newer features have expanded that information considerably.

4. Security findings
Severity definitions throughout this report are based on the probable impact and the conditions necessary for the problem to occur.

Severity	Meaning
Critical	Confirmed condition requiring immediate containment
High	Significant confidentiality, integrity, availability or reliability concern
Medium	Meaningful weakness with additional conditions or limited impact
Low	Hardening, maintainability or relatively minor correctness issue
Verification	Requires deployment information or a policy decision
I did not establish a current critical authentication compromise. Several high-priority findings still need resolution.

SEC-01 — Historical private forum content needs an explicit publication policy
Severity: High — Potentially immediate privacy concern

New finding

Relevant files:

board.ts
 — HIDDEN_CATEGORY_IDS
archive.ts
 — getIndex, getForum, getTopic, getProfile, getUserPosts
Your legacy forum archive distinguishes between categories that are displayed normally and categories that are hidden from the initial forum index.

One of those categories is historically named Orb Private.

The current application treats that distinction as a presentation preference. The archive's underlying database functions do not establish a separate authorization policy for private historical content.

What I measured
I inspected both local SQLite exports using aggregate queries only.

Data	Lite export	Full export
Forums	21	25
Topics	4,636	6,029
Posts	53,330	69,901
Users	420	571
Database size	24.61 MiB	34.63 MiB
Within the private category hierarchy of the full export:

Metric	Count
Forums including parent category	4
Topic records	1,393
Distinct topics containing posts	1,386
Posts	16,571
Distinct poster IDs	129
This represents approximately 23.7% of the entire archived post collection.

I cannot establish which export is currently deployed.

However, the current archive code references four tables that exist in the full export and are absent from the lite export. Simply replacing the full export with the lite version would therefore be an incomplete fix.

Why this matters
Historical private discussions may contain personal information, internal disagreements, old contact information, development discussions or other material that participants reasonably expected would remain private.

The forum export documentation already acknowledges exclusions and individual redactions.

Recommendation
Make a deliberate decision about the private category before proceeding with further archive development.

My preferred implementation would be a separately generated public archive containing only approved records.

Apply that policy to:

Forum and category records.
Topics and posts.
Individual post lookups.
Member histories and recent posts.
Statistics and post counts.
Attachments.
Profile fields and signatures.
Search results and related links.
The public export must contain the structural tables expected by the current application, even when some contain no publishable records.

Closure criterion: A public archive generated from the source contains zero restricted records or restricted references, verified through automated aggregate checks and representative page fixtures.

SEC-02 — Legacy forum HTML requires stronger output sanitization
Severity: High, conditional on archived content

Relevant files:

Forum topic page
Profile.svelte
The forum renderer converts historical phpBB content into HTML and inserts the result with Svelte's {@html} facility.

This is an understandable requirement for a BBCode archive. The concern is that your renderer assumes much of the original content is already safe and performs transformations on that assumption.

The original archive predates the present application by well over a decade. Its content should be treated as untrusted imported data.

I found no comprehensive final HTML sanitization stage.

Recommendation
Sanitize the finished output after BBCode transformations.
Permit a narrow list of formatting elements and attributes.
Validate links and image destinations separately.
Restrict embedded resources and inline styling.
Apply identical controls to signatures, poll content and profile fields.
Prefer performing the expensive sanitization during archive generation.
OWASP specifically recommends HTML sanitization where an application must display user-authored formatting. It also warns that additional transformations after sanitization can undermine the result. 

The read-only nature of the forum reduces ongoing exposure. It does not establish that every historical record is safe.

Closure criterion: Representative archive fixtures preserve intended formatting while prohibited markup, attributes and URL schemes are removed consistently.

SEC-03 — Administrative account management is less restrictive than self-service account management
Severity: High

Relevant files:

Administrative user detail actions
 — lines 49, 84, 97 and 108
Your normal account system requires additional proof for several security-sensitive changes.

The administrative interface permits substantially broader changes after a successful administrative session check.

Those operations include changing email addresses, removing linked identities, modifying roles and resetting two-factor authentication.

The existing owner protections are good. However, the permission model does not adequately distinguish between routine administration and security-critical identity changes.

Recommendation
Introduce separate permissions and authentication requirements.

Operation	Recommended requirement
View general account information	Administrative viewer permission
Edit ordinary profile information	Administrative management permission
Disable a normal account	Administrative management and recorded reason
Change an account's login email	Recent reauthentication
Reset two-factor authentication	Reauthentication and explicit recovery workflow
Promote someone to administrator	Owner authorization
Manage another administrator's credentials	Owner authorization
Change your own security settings	Normal account security workflow
Require current credentials or a verified provider reauthentication for sensitive actions, consistent with OWASP's authentication guidance. 

For particularly sensitive changes, revoke existing sessions and send a notification to previously verified contact information when available.

Closure criterion: Every credential-changing administrative action has an explicit authorization policy, independently verified identity proof where appropriate, and a reliable audit record.

SEC-04 — Role changes do not establish a fresh security session
Severity: High for privileged promotions

Relevant files:

users.ts
 — setUserRole, line 252
The role-changing database function prevents assigning the owner role and changing the existing owner's role.

It does not explicitly exclude anonymous game accounts or disabled accounts from receiving privileged assignments.

Role changes also do not rotate or invalidate existing sessions.

Because the session lookup reads the current role from the database, an existing session inherits newly granted privileges.

Immediate recognition of demotions is useful. Promotions deserve stricter handling.

Recommendation
Prevent anonymous accounts from receiving privileged roles.
Prevent disabled accounts from being promoted.
Require a permanent, verified identity for privileged roles.
Require two-factor authentication for administrators and owners.
Revoke existing sessions when granting administrative capabilities.
Include security-sensitive role changes in the account authorization version.
Require the promoted user to complete a new login.
OWASP recommends renewing session identifiers following privilege-level changes. 

An existing administrator must currently authorize the role change. I found no evidence that an ordinary member can directly assign themselves an administrative role.

SEC-05 — Administrative viewers receive more personal information than the permission name suggests
Severity: Medium to high, depending on who receives viewer access

Relevant files:

The current viewer restrictions correctly mask email addresses and session IP addresses.

However, the account detail loader constructs a full account object and masks selected properties afterward.

A viewer can still receive information such as:

Linked provider usernames.
Session user-agent strings.
Session record identifiers.
Recovery-code counts.
Profile settings.
Character information.
Account disablement explanations.
Discord account associations.
Discord membership and voice activity.
Orbot operational diagnostics.
The session record identifiers are hashed database identifiers. I did not establish that they can be used as login credentials.

Some of this information was deliberately left visible in Audit 004. The amount available has grown since that decision.

Recommendation
Construct separate response models for viewers, managers and owners.

A viewer should receive only fields required for a specific task. Adding a new database property or administrative feature should require an intentional decision before that property becomes available to viewers.

Also reconsider whether a read-only website administrator should see information from private Discord voice channels.

SEC-06 — Orbot diagnostic recording can collect excessive Discord event data
Severity: High

Relevant files:

client.ts
 — redact, log, raw gateway handling and orbotStatus
This deserves attention because the recent LFG implementation introduced interactive Discord operations.

The diagnostic recorder serializes raw Discord gateway event data, truncates the output and places it in an application log.

The current controls include:

Control	Current value
Maximum recorded log entries	300
Diagnostic recording period	15 minutes
Maximum event text length	2,000 characters
Explicit bot-token removal	Yes
The token-redaction function protects the configured bot token. It does not provide a general guarantee that every sensitive field in a Discord event is removed.

Discord interactions themselves contain short-lived credentials and potentially sensitive metadata. Discord documents a 15-minute interaction-token lifetime. 

I did not observe or extract any live credentials.

Recommendation
Replace generic event serialization with an allowlist of diagnostic fields, such as event type, processing duration, success status and a non-sensitive reference.

Additional controls:

Restrict detailed diagnostics to the owner.
Avoid transferring the entire log on every Orbot dashboard tab.
Clear temporary diagnostic data when recording ends.
Exclude credentials and unnecessary personal information before formatting any log message.
Apply the same sanitization to exceptions and failed external requests.
OWASP's logging guidance specifically identifies authentication credentials, access tokens and session information as data requiring exclusion or protection. 

SEC-07 — Discord role-granting safeguards need to be evaluated at assignment time
Severity: High, dependent on Discord configuration

Relevant files:

reactivate.ts
 — roleRefusal, reactivateMember
lfg.ts
 — onRole
The Reactivate implementation does a useful safety check when a role is initially selected.

The eventual role assignment does not repeat the complete safety validation.

Discord role permissions can change independently of the website configuration.

The LFG role system has a different issue. It finds roles by name and compares their server-level permissions with the default role.

Discord also supports channel-specific permission overrides. A role's effective access can therefore differ from what its server-level permission bits suggest. 

Recommendation
Create a centralized role-assignment policy used by every automated role-granting feature.

It should verify:

The configured guild.
The immutable role ID.
The role's current existence and editability.
The effective permissions being granted.
Relevant channel-specific permissions.
The intended role hierarchy.
The member's current eligibility.
Use dedicated notification roles with an explicit assignment allowlist.

A renamed or reconfigured role should cause assignments to stop until the configuration is reviewed.

Closure criterion: Simulated role changes after configuration cannot cause Orbot to grant permissions beyond the approved policy.

SEC-08 — Analytics needs consistent IP handling and stronger privacy boundaries
Severity: Medium

Relevant files:

Header.svelte
There are three separate issues.

Inconsistent client IP determination
Most security-sensitive application code uses SvelteKit's configured client address.

The analytics endpoint independently selects the first forwarded address.

Your documented production architecture uses Cloudflare Tunnel and a Node application configured with a forwarded-address depth.

Those two approaches can produce different results.

Cloudflare documents how forwarded-address headers are constructed and the conditions necessary before trusting them. 

Use one centrally configured and verified client-address function for authentication, analytics, geographic lookup and rate limiting.

Administrative activity and GoatCounter
The internal pageview recorder skips administrative users. The GoatCounter function does not apply the same administrative exclusion.

Additionally, some administrative page titles contain account display names.

This creates a potential external telemetry disclosure that is separate from the credential-route filtering introduced in Audit 002.

Analytics input
The analytics endpoint accepts JSON and converts fields into strings without consistently requiring a valid object.

It should use the existing jsonObject() helper and store canonical, approved page paths.

Arbitrary submitted analytics paths should also be treated as untrusted when displayed in the administrative live feed.

Recommendation: Create a single analytics eligibility decision shared by both analytics systems.

SEC-09 — Missing application-level browser security controls
Severity: Medium

Relevant files:

Header.svelte
The current application explicitly protects authentication-related pages with restrictive referrer and cache settings.

I did not find a comprehensive application-level Content Security Policy.

Your website loads several external resources, including analytics, fonts, WoW scripts, model viewer dependencies and external images.

I recommend introducing the following controls.

Control	Recommendation
Content Security Policy	Begin in report-only mode and progressively enforce it
Referrer Policy	Restrict sensitive routes and avoid unnecessary transmission
MIME sniffing protection	Establish consistently across application and proxy responses
Frame embedding	Restrict to approved use cases
Permissions Policy	Disable unused browser capabilities
Administrative caching	Explicit private, no-store where sensitive information is returned
Third-party scripts	Minimize, pin and integrity-check where feasible
HTTPS enforcement	Verify at the actual production edge
Cloudflare may already provide some of these headers. That requires live response verification.

Your Caddy configuration cannot be considered evidence of live protection because your deployment documentation states that Caddy is outside the active traffic path.

SEC-10 — Outbound network requests need a shared defensive policy
Severity: Medium to high

Relevant files:

Tribes server discovery
The individual server detail handler contains address validation and known-server checks.

The background master-server discovery process uses information supplied by external master servers and starts queries against the returned addresses.

I did not find equivalent comprehensive validation and concurrency budgeting at that stage.

Gallery image downloads
The download handler accepts a stored database image URL originating from Steam.

It applies a timeout, which is good, but should also enforce approved destinations, response size and image content types.

WoW asset handling
The model viewer handler has a fixed upstream location and restricted asset-path format. Those are good controls.

The remaining concerns are response-size ceilings, redirect behavior, request volume and caching outside the application process.

Recommendation
Establish common outbound request policies for each integration:

Approved destinations.
Approved protocols.
Address validation where destinations are dynamic.
Redirect validation.
Maximum response size.
Connection and total timeouts.
Concurrent request limits.
Safe client-facing error responses.
OWASP's server-side request guidance supports explicit destination validation and control over redirects. 

SEC-11 — Sensitive upstream errors are returned too directly
Severity: Medium

Several API handlers return error.message to the browser.

The Blizzard integration can construct error messages containing:

An upstream URL.
The upstream response body.
Internal integration details.
Specific failure information.
Relevant files:

Your global production error handler deliberately returns a generic message. Individual API handlers frequently override that behavior.

Create a standardized external-service error type with an approved public message, internal diagnostic information and a request reference.

Also sanitize negative-cache records before storing error information.

SEC-12 — Secrets and build output
Severity: Medium — Operational hardening

Positive findings
I reviewed:

Current Git-tracked paths.
Pending changes.
Historical Git paths.
Static assets.
Existing compiled browser files.
Source-map filenames.
Matching values from available private configuration without including them in the report.
I found no matching configured private credential values in the inspected browser JavaScript.

I also found no obvious current tracked environment file, private-key file, SQL dump or database backup in the Git inventory.

Remaining concerns
Server build artifacts contain compiled private configuration values.

This follows from the use of SvelteKit's static private environment imports. The existing server build included literal values from private configuration.

Server-only bundles normally remain inaccessible to visitors. Nevertheless, they should be protected like the environment file itself.

Consider using dynamic private configuration for secrets that need to be rotated independently of a build.

I also found historical references to npm-debug.log in Git history. Review those historical contents under your credential-management process. The existence of the filename alone does not establish a disclosure.

Dependency configuration
The lockfile contains:

Check	Result
Resolved package entries	408
Entries outside the normal npm registry	0
Plain HTTP package sources	0
Missing integrity hashes among resolved entries	0
These are positive supply-chain hygiene indicators.

I did not complete a live dependency-advisory audit or establish that all installed versions are free of known vulnerabilities.

5. Authentication and account security
What is already implemented well
I specifically looked for regressions in the previous authentication fixes.

Control	Assessment
Argon2 password hashing	Appropriate baseline configuration
Missing-account password timing	Correctly separated from authentication success
Session token generation	Strong random identifiers
Stored session tokens	Hashed
Production cookie security	Secure, HttpOnly and SameSite settings present
Session expiration	Enforced by database lookup
Session revocation	Present
Password reset token lifetime	One hour
Reset token consumption	Transactional
Password reset session invalidation	Present
Provider flow expiration	Ten minutes
Provider flow binding	Present
Two-factor challenge lifetime	Five minutes
Authenticator step replay protection	Present
Recovery-code consumption	Present
Anonymous account upgrade session handling	Improved
Disabled account authentication	Checked
Administrative route permissions	Server-side checks present
The password verification regression from Audit 002 remains corrected. I independently confirmed that the missing-password branch fails even when its timing-only verifier reports success.

Remaining authentication concerns
AUTH-01 — Two-factor setup should have its own expiration
Severity: Medium

A pending authenticator setup stores its encrypted secret against the user account.

The setup process would be stronger with:

An enrollment expiration.
Binding to the initiating session.
A maximum setup-generation frequency.
Explicit cancellation.
Replacement of abandoned enrollment data.
Revalidation of the current session at confirmation.
The current confirmation logic does correctly require a valid code and revoke other sessions.

AUTH-02 — Account deletion for provider-only users
Severity: Medium

Account API
 — deleteAccount

The passwordless deletion confirmation uses the display name alongside a recent-sign-in requirement.

A display name is suitable for confirming intent. It provides little additional identity assurance.

Require a fresh provider authentication or another enrolled authentication factor before permanent deletion.

AUTH-03 — Email verification should be atomic
Severity: Medium

Email verification consumes a token and subsequently marks the email verified through a separate database operation.

A failure between those operations can leave a legitimate verification link consumed without completing verification.

Your password-reset implementation already demonstrates the stronger transactional approach.

There is an additional usability concern with verification consuming tokens during a GET request. Email security software sometimes accesses links automatically.

A confirmation screen followed by an explicit action would be more reliable.

AUTH-04 — Email feature configuration is inconsistent
Severity: Medium

The application can report that email and password sign-in are disabled while the password login handler still accepts existing password accounts.

You need a clear separation between:

Password authentication availability.
New account registration.
Email delivery.
Password recovery.
Email-based account modifications.
These are distinct capabilities. They should not depend on one ambiguously named status flag.

AUTH-05 — Production secret configuration requires verification
Severity: Deployment verification

The local configuration I inspected did not include several expected runtime settings.

Setting	Purpose
AUTH_SECRET	Persistent signing of application authentication data
TOTP_KEY	Dedicated authenticator seed protection
SMTP_URL	Email relay
MAIL_FROM	Sender identity
ORIGIN	Canonical application origin
Your PM2 configuration supplies an origin fallback. Production may supply the remaining values outside the repository.

The signing code deliberately refuses to operate in production without its required secret. That is a good failure behavior, but the problem can remain undetected until a particular feature is used.

Add a startup configuration validation report that confirms enabled services have the required settings without logging their values.

AUTH-06 — Session duration and renewal
Severity: Low to medium

Current configuration:

Setting	Value
Session lifetime	30 days
Renewal threshold	15 days remaining
Last-seen update frequency	Approximately hourly
Recent-sign-in requirement	10 minutes
These are reasonable general-user settings.

Privileged accounts would benefit from a shorter maximum authenticated lifetime and additional proof before sensitive actions.

The application should also avoid treating routine session renewal as evidence of recent authentication.

AUTH-07 — Rate limiters are process-local
Severity: Medium

The application includes useful rate limits.

Operation	Existing limit
Password login by IP	20 per 15 minutes
Password login by email	8 per 15 minutes
Account security actions	10 per 15 minutes
Registration	5 per hour
Guest account creation	10 per hour
Email by address	3 per hour
Two-factor failures	6 per 15 minutes
The limitation is that counters reside in application memory.

They reset when the application restarts and would be independent across multiple application processes.

For the current single-process installation, this may remain acceptable with verified edge protections. Revisit it before adding workers or distributing the application.

I would also enforce the existing password length ceiling before expensive verification operations and establish consistent body-size limits.

6. Account popup and profile integrity
PROFILE-01 — Autosave can overwrite newer settings
Severity: Medium

AccountModal.svelte
 — queueProfileSave, load, act, close

The profile controls share a debounce timer.

The visibility selection uses a 400 ms delay. Other profile settings use a 600 ms delay.

The delayed callback reads the mutable form object when it executes.

This creates several reliability concerns:

Closing and reopening the popup while a save is pending.
A subsequent account load replacing the local form.
Multiple saves completing in a different order.
A failed network request leaving the displayed state different from the database.
An earlier response overwriting the feedback for a later operation.
The earlier Audit 001 correctly identified that a queued save continues after closing. The more significant issue is the interaction between delayed saves and replacement of the form data.

Recommended approach
Capture an immutable snapshot when scheduling a save.
Serialize saves for the same profile.
Track the most recent acknowledged revision.
Preserve unsaved edits when account data refreshes.
Surface network failures explicitly.
Treat privacy-setting changes as especially important.
The server-side profile validation is good. Invalid visibility values are rejected, and the allowed game identifiers are checked before replacing the stored settings.

PROFILE-02 — Default public profile content
Severity: Privacy decision

Public member profiles may include linked Battle.net information and character lists.

The existing visibility choices are understandable, and the signed-in visibility setting is accurately described by the UI.

I would nevertheless make the disclosure of linked game identities more explicit during linking. Someone linking a gaming account may reasonably expect authentication functionality without realizing that additional information will become visible on their profile.

Consider individual visibility controls for linked identities.

PROFILE-03 — Obsolete account dashboard
Severity: Low to medium

Old dashboard

There is a separate dashboard page containing placeholder account information, password fields, notification controls and administrative interface elements.

The controls appear to be demonstration UI with no corresponding account-management implementation.

I found no evidence that these placeholder controls grant administrative capabilities.

They do create misleading functionality and duplicate the newer account popup.

I would remove or explicitly restrict this obsolete page after confirming that nothing still references it.

7. Database audit
7.1. Are your queries properly sanitized?
For the inspected application code, parameter handling is one of the stronger parts of the project.

You use PostgreSQL through Postgres.js tagged templates.

I parsed the application source and identified the following SQL expressions.

SQL tag	Occurrences
sql	232
tx	64
db	8
query	4
transaction	2
Total	310
These include SQL fragments used to construct other queries.

Postgres.js automatically separates interpolated parameter values from the SQL statement when used through its tagged-template interface. 

Positive findings
Database values are generally parameterized.
User search patterns escape wildcard characters.
Sort options use predetermined SQL fragments.
Dynamic cache table identifiers are allowlisted.
Analytics table selection uses predetermined names.
Account UUIDs receive validation in important administrative routes.
Transactions protect many multi-step operations.
Unique constraints enforce several important relationships.
I found no ordinary application request handler directly passing caller-supplied SQL into a raw execution facility.
Raw SQL usage
The application migration runner uses tx.unsafe(body).

That is expected for executing trusted migration files.

Migration runner
 — line 31

The separate forum import utility also constructs raw schema statements using local export metadata. Keep that utility restricted to trusted, validated input.

Remaining database-input issues
Parameter binding does not solve every database problem.

The following still deserve attention:

Issue	Recommendation
Numeric identifiers accepted without useful maximums	Validate against the destination column's range
UUID inputs from multiple routes	Use the same validated helper everywhere
Large requested pagination offsets	Establish meaningful limits or cursor pagination
Dynamic object-key checks using in	Prefer Object.hasOwn() for approved values
Arbitrary external API identifiers	Validate against known identifiers before caching
Updates that affect zero rows	Verify the affected row count before returning success
Multiple-step operations	Commit all dependent changes together
Cache data	Validate externally sourced objects before persistence
My assessment is no obvious direct SQL injection pattern in the reviewed application SQL.

That is materially different from certifying every production query, database role and external utility.

7.2. Your migrations do not describe the entire database
Severity: High — Reliability and disaster recovery

This is one of the most important database findings.

You have 24 numbered migrations that define 21 surviving application tables.

You also have tables established through runtime initialization and tables the application expects to exist from earlier setup work.

I did not find tracked migrations establishing the following important tables.

Table	Used by
json_cache	General external API caching
wow_cache	WoW API caching
wow_roster_daily	Historical roster tracking
wow_activity	Historical activity and achievements
steam_screenshots	Gallery and screenshot synchronization
Additional tables are created or imported through separate mechanisms:

page_hits
page_hits_demo
schema_migrations
Multiple phpbb_* tables
Consequence
A clean database initialized solely from your tracked migrations would lack major parts of the application's expected schema.

That makes it difficult to:

Restore a damaged deployment.
Create an identical staging environment.
Establish a reliable continuous integration environment.
Verify expected indexes.
Detect differences between development and production.
Recreate the application years from now.
Recommendation
Create a complete database baseline.

Document every table's:

Columns and data types.
Primary key.
Unique constraints.
Foreign keys.
Check constraints.
Indexes.
Default values.
Retention policy.
Source of truth.
Ownership and permissions.
Keep imported historical data separate from normal migrations, but include its expected schema and a documented import process.

Add an automated clean-database initialization test.

Closure criterion: A blank disposable PostgreSQL database can be initialized entirely from version-controlled definitions and documented fixture imports, with every application feature able to execute its normal queries.

7.3. Table-by-table review
Authentication and accounts
Table	Assessment	Recommendation
users	Appropriate	Preserve case-insensitive unique identifiers and owner protections
sessions	Appropriate	Consider a composite user and activity index after measuring
oauth_accounts	Appropriate	Existing ownership and uniqueness constraints are valuable
email_tokens	Potentially redundant index	Review the original user-only index
recovery_codes	Appropriate	Keep account-scoped lookup and single-use consumption
auth_flows	Possible missing index	Review indexing of the session foreign key
profiles	Appropriate	Existing one-to-one relationship is sensible
member_characters	Appropriate	Existing user lookup index is useful
I would not combine these tables to reduce the table count. They represent different security and retention requirements.

Administration and application settings
Table	Assessment	Recommendation
audit_log	Useful and justified	Improve atomicity and sensitive-field retention
job_runs	Good	Existing retention of 50 runs per job is reasonable
site_settings	Good	Keep small configuration records separate from operational data
schema_migrations	Necessary	Consider migration checksums
pogotron_clips	Appropriate	Existing uniqueness is sufficient at this scale
pogotron_clip_failures	Removed	Migration 019 already removes it
Discord and Orbot
Table	Assessment	Recommendation
orbot_lease	Useful	Improve ownership transition handling
orbot_settings	Appropriate	Prevent concurrent read-modify-write conflicts
orbot_rooms	Good	Reconcile against actual Discord channels
orbot_member_activity	Growing	Establish departed-member and retention policies
orbot_message_reactions	Significant growth potential	Add deletion reconciliation and review aggregation
orbot_lfg_groups	Good	Existing group limits reduce indexing requirements
orbot_lfg_members	Good	Appropriate primary and reverse lookup indexes
orbot_lfg_rooms	Good	Ensure detached room records are eventually cleaned
orbot_lfg_pings	Needs cleanup	Purge cooldown records that no longer serve a purpose
Analytics, external data and legacy tables
Table	Assessment	Recommendation
page_hits	Significant growth potential	Establish retention and aggregation
page_hits_demo	Development-only concern	Keep isolated from production and normal read requests
json_cache	Useful	Improve failure metadata and duplication
wow_cache	Useful	Separate stale successes from recent failures
wow_roster_daily	Potentially wasteful	Reduce repeated full historical processing
wow_activity	Needs review	Bound growing join-event reads
steam_screenshots	Highest storage inefficiency concern	Remove unnecessary duplication and reconcile visibility
phpbb_*	Appropriate as a read-only archive	Establish a complete sanitized export and schema
7.4. Index recommendations
These are candidates based on the actual query shapes. Production statistics are required before applying or removing indexes.

Recommended candidates
Table	Candidate index	Priority	Reason
auth_flows	(session_id) where non-null	Medium	Foreign-key cleanup during session deletion
email_tokens	(expires_at)	Low	Expired-token cleanup if volume increases
sessions	(user_id, last_seen_at DESC)	Medium	Account device lists and last-activity queries
steam_screenshots	(app_id, file_created_at DESC NULLS LAST, steam_file_id DESC)	High	Game-specific ordered gallery queries
steam_screenshots	(file_created_at DESC NULLS LAST, steam_file_id DESC)	High	Global chronological gallery queries
steam_screenshots	(steam_id, file_created_at DESC NULLS LAST, steam_file_id DESC)	Conditional	Member-filtered galleries
wow_roster_daily	(edition, snapshot_date DESC)	Medium	Latest snapshots by edition
wow_activity	(event_ts DESC NULLS LAST) with an appropriate event filter	Medium	Recent activity retrieval
phpbb_posts	(poster_id, post_time DESC, post_id DESC)	Medium	Member posting histories
orbot_lfg_pings	(pinged_at)	Low	Retention cleanup if needed
orbot_message_reactions	(channel_id)	Conditional	Channel deletion and reconciliation
page_hits	Additional indexes only after measuring	Conditional	Aggregations may benefit more from rollups
For screenshot indexes, consider restricting the index to records with preview images where appropriate.

PostgreSQL does not automatically create an index on the referencing side of every foreign key. Your auth_flows.session_id relationship deserves explicit consideration. 

Potentially redundant indexes
The most straightforward candidate is:

email_tokens_user_id_idx

Migration 001 originally introduced an index on user_id.

Migration 010 subsequently introduced a unique index on (user_id, purpose).

The newer composite index can generally satisfy the original user-only lookup because user_id is its leading column. PostgreSQL documents this behavior for multicolumn B-tree indexes. 

I would inspect usage statistics before removing the older index.

Other candidates:

The existing single-column phpbb_posts.poster_id index if replaced by the proposed composite index.
The Orbot emoji index if production plans demonstrate that the main aggregation reads the entire table anyway.
Any existing screenshot index covered by a more useful composite index.
Indexes I would avoid adding immediately
Additional indexes on tiny settings tables.
Separate indexes for every boolean flag.
Broad JSONB indexes without known filtered JSON queries.
Additional LFG group indexes solely for sorting 25 open groups.
An ordinary B-tree index intended to accelerate arbitrary substring searches.
Indexes duplicating primary or unique constraints.
Every additional index has a storage and write-maintenance cost.

7.5. Steam screenshot synchronization is doing unnecessary work
Severity: High — Database efficiency and privacy

steamScreenshots.ts
 — saveScreenshots, syncMemberScreenshots

This is the database feature I would optimize first.

Problem A — Duplicate URL storage
The synchronization code assigns the screenshot's image URL to both image_url and full_url.

I found no corresponding application retrieval requirement justifying both copies.

If these columns always contain the same value, one should be removed after checking historical records and external consumers.

Problem B — Duplicate screenshot metadata in the cache
The synchronization process stores:

The screenshot records in steam_screenshots.
The fetched screenshot collection in the general JSON cache.
The application appears to use the cached collection primarily to determine whether another refresh is necessary.

That is a significant amount of potential duplication.

I would replace the cached screenshot collection with lightweight synchronization metadata containing:

Member ID.
Most recent successful synchronization.
Source count.
Last observed change.
Failure state.
Next scheduled attempt.
Problem C — Rewriting unchanged rows
The screenshot upsert updates every column on a conflict, including the fetch timestamp.

Even an unchanged screenshot receives an update whenever it is refreshed.

This can create unnecessary:

PostgreSQL row versions.
WAL traffic.
Index maintenance.
Dead tuples.
Autovacuum work.
Storage growth.
Update a screenshot only when its meaningful data changes.

Move synchronization timestamps into a member-level record.

Problem D — Removed or private screenshots
The refresh process inserts and updates public screenshot records. I found no equivalent reconciliation process for screenshots that disappear from the public source.

This matters when:

Someone changes screenshot visibility.
A screenshot is deleted.
A member leaves the Steam group.
A source returns an incomplete collection.
The application should distinguish a complete successful synchronization from a partial or failed synchronization before modifying visibility.

A failed Steam response must not remove an entire member's gallery.

Problem E — Oversized batch inserts
The screenshot upsert supplies eleven parameterized fields per record.

Your installed Postgres.js implementation enforces the PostgreSQL parameter-count ceiling.

A sufficiently large screenshot collection could exceed that ceiling at approximately 5,958 records in a single statement.

Use bounded batches of perhaps 250–1,000 records, verified against actual payload sizes.

7.6. Gallery queries will become expensive as the collection grows
Severity: Medium to high

Relevant files:

The gallery currently has several expensive query shapes.

Full-gallery retrieval
The game gallery can return an entire filtered collection.

Even if the database can retrieve the rows quickly, the application must serialize them, transfer them, parse them and construct browser state.

Introduce incremental loading or cursor pagination.

Chronological viewer
The viewer uses window functions to rank the filtered screenshot collection and subsequently select a small window around the current screenshot.

That is convenient, but it can require processing the entire filtered collection just to retrieve approximately 31 surrounding items.

The proposed chronological indexes would enable a more efficient keyset-based approach.

Random selection
ORDER BY random() is acceptable for a small collection.

As the table grows, it becomes increasingly expensive because PostgreSQL must consider the candidate set before selecting the result.

At larger volumes, use a maintained random selection strategy or sampled candidate pool.

Stable ordering
Use a deterministic secondary ordering key wherever screenshot creation timestamps can match.

The viewer already uses a file ID as a secondary key. Other gallery queries should consistently do the same.

7.7. Analytics is your most query-intensive dashboard
Severity: Medium to high

analyticsStats.ts
 — analyticsStats, records, analyticsLive

I counted the SQL statements involved in an ordinary dashboard request.

Component	Estimated SQL statements
Main historical analytics queries	19
All-time record calculations	2
Live visitor calculations	3
Typical dashboard analytics request	24
Additional all-time date discovery	1
Authentication and conditional configuration reads	Additional
This excludes first-time table initialization.

The application database pool has a maximum of ten connections.

Launching 24 statements through Promise.all() means that some must queue. Depending on PostgreSQL configuration, other requests may also compete for those connections.

The dashboard repeatedly processes overlapping portions of the same page_hits table.

Specific recommendations
Precompute daily historical totals.
Cache expensive historical dashboard results.
Keep the small real-time queries separate.
Combine closely related aggregations where practical.
Avoid recomputing all-time records on every visit.
Limit historical aggregation concurrency.
Establish a raw-data retention policy.
Preserve aggregate statistics for longer periods.
A sensible starting policy for a community website might be:

Data	Suggested retention
Detailed recent visit records	90–180 days
Daily statistical aggregates	Indefinite if sufficiently anonymized
Operational live visitor information	Short-lived
Individual authentication audit records	Existing one-year policy, subject to your privacy requirements
These are proposed operational settings, not existing requirements.

Illustrative growth
Pageviews per day	Rows after one year
100	36,500
500	182,500
1,000	365,000
5,000	1,825,000
10,000	3,650,000
Your current traffic may be well below these figures.

The issue is that the current architecture performs increasingly expensive analytical work as historical records accumulate.

7.8. WoW historical storage
Severity: Medium

Relevant files:

Repeated roster snapshots
The daily roster table stores complete JSON roster snapshots.

This is convenient for historical reconstruction but duplicates much of the same information every day.

I would retain the ability to reconstruct historical rosters while evaluating whether you need every upstream property in every snapshot.

Possible improvements:

Store a smaller normalized historical representation.
Record changes separately from periodic complete snapshots.
Maintain a roster membership history table.
Store counts and activity facts separately.
Avoid processing unchanged historical snapshots repeatedly.
Historical backfill
The current historical processing reads observations across an edition's available history and compares them to generate join records.

The in-process memoization is useful, but a restart can require repeating historical work.

Store a durable last-processed snapshot marker.

Activity retrieval
getStoredActivity() retrieves all historical join events alongside a limited recent collection of other activity.

The join collection can continue growing indefinitely.

Introduce date boundaries, pagination or a distinct historical retrieval function.

Talebound processing
The feature calculates progress across multiple members through parallel asynchronous operations.

This can produce substantial fan-out across the cache and database.

Batch shared information, limit concurrent member processing, and cache the assembled result where appropriate.

7.9. Forum database design
Severity: Medium

The import script establishes several useful indexes, including indexes for:

Forum ordering.
Topics within forums.
Posts by topic and date.
Posts by author.
Poll options.
Attachments.
Username lookup.
Group membership.
These are broadly sensible.

A more useful author-history index would include the post timestamp and post ID, matching the actual ordering of the profile and post-history queries.

Potentially unnecessary imported tables
The full local export contains 16 tables.

The current archive database implementation directly references 12 distinct phpbb_* tables.

The following four appear unnecessary to the currently inspected database queries:

Table	Local record count
smilies	497
bbcodes	2
icons	10
config	11
Some of these may still be useful to your export tools or future archive improvements.

They are too small to justify immediate removal. I would document them as historical support data and avoid bringing unrelated original forum tables into the public application database.

Archive scale
The full export has fewer than 70,000 posts.

That is a manageable size for PostgreSQL with appropriate indexes.

The existing process-level caching of small reference tables is reasonable at this scale.

Your forum database's primary concern is privacy and reproducibility. Storage optimization is secondary.

7.10. Cache architecture
Severity: Medium

You have two major cache tables with similar structures.

json_cache
wow_cache
I would not merge these immediately.

They have different key-generation rules and some different failure semantics. Consolidating the duplicated implementation behind a shared internal cache service would provide much of the maintainability benefit.

What is good
Explicit cache lifetimes.
In-flight request deduplication.
Stale-data fallback.
Parameterized key handling.
Escaped prefix matching.
Scheduled cleanup.
WoW cache keys preserve accented characters better than the general cache.
What needs improvement
Expired entries are eventually removed
Both cache systems remove entries more than 30 days beyond their lifetime.

Your existing audit instructions ask whether API-backed features can remain operational indefinitely using the last successful data.

The current approach does not satisfy that objective.

For durable reference material, retain the last known valid value independently of refresh failures.

For time-sensitive data, preserve the information for display only with an explicit outdated-state indicator.

Cached null values
The generic cache uses null to indicate the absence of a cached result.

Some fetchers legitimately return null, including portions of GTA's weekly supplementary information.

Those values can be stored successfully but subsequently treated as cache misses.

Use a distinct cache-entry structure that represents whether a record exists independently of its value.

General cache keys can collide
The general-purpose cache key normalizes characters and joins components with hyphens.

Different combinations of components can produce the same resulting string.

The newer WoW key implementation already provides a better example by preserving meaningful characters and separating components unambiguously.

Failure information should be separated from successful data
A failed refresh, a temporarily missing upstream resource and a successful empty result have different meanings.

The cache should distinguish them.

Recommended metadata:

Field	Purpose
last_success_at	Age of verified information
last_attempt_at	Most recent refresh attempt
next_attempt_at	Controlled retry timing
failure_count	Escalating retry delay
last_failure_type	Safe operational diagnosis
expires_at	Efficient expiration lookup
data	Most recent valid data
These fields could be implemented selectively. A small website does not need a sophisticated distributed caching platform.

7.11. Administrative cache browser
Severity: Medium

You have implemented a paginated cache-tree endpoint, which is a good direction.

However, the initial administrative cache page loader still retrieves a complete cache snapshot alongside totals.

The WoW key parsing also performs relatively complex SQL processing to accommodate historical formats.

This creates a situation in which the application can do much of the expensive work before requesting paginated results.

I recommend:

Loading only the initial directory level.
Requesting later directory levels on demand.
Caching approximate or recently calculated totals.
Migrating legacy keys once to a canonical representation.
Avoiding repeated legacy-key reconstruction in routine administrative reads.
The existing cache-size calculation measures JSON payload storage. It does not represent total PostgreSQL table size including indexes, dead tuples, related storage and overhead.

7.12. Estimated database activity per user operation
The following are source-derived estimates under normal conditions with initialized tables. Actual round trips depend on authentication, cached state, request order and feature flags.

Operation	Approximate database work
Authenticated ordinary page	One session read, occasional session update
Account popup	One session read plus four account-related reads
Account popup with two-factor enabled	One additional recovery-code count
Profile autosave	Session read and profile upsert, potentially followed by invalidation
Administrative users list	Session read, user list, filtered total, headline counts
Administrative analytics	Session read plus approximately 24 analytics statements
Cache browser	Session read, complete snapshot and two totals
LFG join	Lease validation, group lock, membership read, insert and subsequent Discord updates
Free games page	Approximately nine general-cache reads
GTA weekly updates	Approximately 11–12 cache reads under the typical complete-data path
Steam screenshot synchronization	At least one cache lookup per roster member, plus refresh writes
Forum initialization	Seven parallel reference-data queries, memoized until process restart
Forum topic	Topic lookup, posts, count, poll data and conditional attachment lookup
An important distinction here is that the administrative account list uses correlated subqueries within its SQL statement. Those have a processing cost, but they do not constitute one separate database round trip per account.

I would avoid indiscriminately removing fresh authorization reads to improve these numbers.

7.13. PostgreSQL server configuration
Status: Requires live database evidence

Your application maintains a shared database client with a maximum of ten connections.

That is entirely reasonable as a starting point for a single Node process on your current deployment architecture.

I would retain that limit until actual monitoring establishes a need to change it.

Configuration items requiring verification
Setting	What I would verify
PostgreSQL version	Supported release and current security maintenance
Database listening interfaces	Restricted to required hosts
Authentication configuration	Appropriate authentication and network restrictions
TLS	Protected connections where traffic crosses networks
Application role	Only necessary operational permissions
Migration role	Separate schema-management capabilities
Statement timeout	Expensive requests cannot occupy a connection indefinitely
Lock timeout	Normal application operations fail predictably during contention
Idle transaction timeout	Abandoned transactions cannot hold locks indefinitely
Autovacuum	Healthy operation, particularly on cache and screenshot tables
Logging	Slow-query visibility without leaking sensitive parameters
Backups	Automated, retained and restorable
Restore testing	Periodic recovery into an isolated database
Runtime schema changes
The current application runs migrations at startup and separately initializes the analytics table.

This means the running application's database identity needs broader privileges than ordinary website operations require.

I would eventually separate deployment-time schema management from the website's normal database identity.

Read-only database measurements still needed
These two reports would resolve most of the unanswered table-size and index-usage questions.

SELECT
    schemaname,
    relname AS table_name,
    n_live_tup AS estimated_rows,
    n_dead_tup AS dead_rows,
    seq_scan,
    idx_scan,
    pg_size_pretty(pg_table_size(relid)) AS table_size,
    pg_size_pretty(pg_indexes_size(relid)) AS index_size,
    pg_size_pretty(pg_total_relation_size(relid)) AS total_size,
    last_autovacuum,
    last_autoanalyze
FROM pg_stat_user_tables
ORDER BY pg_total_relation_size(relid) DESC;

SELECT
    s.relname AS table_name,
    s.indexrelname AS index_name,
    s.idx_scan,
    s.idx_tup_read,
    pg_size_pretty(pg_relation_size(s.indexrelid)) AS index_size,
    i.indisprimary AS primary_key,
    i.indisunique AS unique_index,
    pg_get_indexdef(s.indexrelid) AS definition
FROM pg_stat_user_indexes s
JOIN pg_index i ON i.indexrelid = s.indexrelid
ORDER BY s.relname, s.idx_scan;

Both are read-only catalog queries.

I would additionally collect normalized execution statistics through pg_stat_statements if available. PostgreSQL provides call counts, execution costs and block-access statistics through that extension. 

An index with zero scans should never automatically be classified as unnecessary. The observation period, database restart history and constraint requirements all matter.

8. Orbot and recently added Discord functionality
The new Discord functionality is the largest expansion of your application's external authority.

ORB-01 — LFG database design is generally sound
The LFG implementation includes several good design decisions.

Relevant files:

Positive findings:

Maximum of 25 open groups.
Unique host relationship within a guild.
Unique group membership.
Foreign-key cleanup of memberships.
Reverse lookup index for member IDs.
Transactional group joining.
Row locks protecting capacity checks.
Advisory locking for group creation and host transfers.
Persistent cooldowns.
Explicit Discord mention restrictions in important messages.
At the current scale, I would leave most LFG indexes alone.

ORB-02 — Group expiration and posting state require stronger consistency
Severity: Medium

The database routines governing joining, extending, posting and pinging groups do not consistently verify every relevant state at the time of mutation.

For example, group existence, current hosting, expiration, group capacity and posting state are sometimes established before a later operation.

Discord interactions can arrive while another action is changing the group.

Recommendation
Define the eligible state for every transition.

Operation	State that must still be true
Join	Group exists, remains open and has capacity
Extend	Acting member is still the host and group is eligible
Ping	Group is active, host is current, capacity remains and cooldown permits
Close	Caller retains authority
Create voice room	Associated group remains valid
Transfer host	Replacement remains eligible
Enforce the final database-dependent conditions within the same transaction as the state change.

ORB-03 — Failed Discord operations can leave inconsistent local state
Severity: Medium

LFG implementation
 — askHost, group creation and ping handling

One example is the host reminder operation.

The database marks the group as having been asked before the external Discord message is confirmed.

If delivery fails, the group can remain marked as asked.

Other operations have similar partial-failure possibilities involving Discord messages, database records and generated voice rooms.

Recommendation
Represent important external operations with distinct pending, successful and failed states.

Implement bounded retry and reconciliation.

The objective should be that a process restart or a temporary Discord outage cannot permanently leave an apparently successful operation unfinished.

ORB-04 — Ping cooldown release requires stronger ownership
Severity: Medium

claimPing() uses a transaction and an advisory lock, which is good.

releasePing() performs separate operations to clear the cooldown after a failure.

The release should identify the specific reservation it is undoing. It should also complete atomically.

That prevents a delayed failed operation from interfering with newer state.

ORB-05 — Lease management during restarts
Severity: Medium

The current lease implementation permits a new instance on the same host and in the same execution mode to replace an existing claim.

That accommodates restarts, but creates a possible overlap during process replacement.

Failed renewal also logs a warning while the previous process may continue running temporarily.

I would introduce a lease generation or equivalent ownership marker and require current ownership before consequential external operations.

The LFG message-deletion handler also performs a database deletion before completing its lease validation. Move ownership validation ahead of the mutation.

ORB-06 — Reaction statistics can drift
Severity: Medium

The reaction table accounts for reaction additions, removals and some clearing operations.

Issues include:

Individual message deletion does not consistently remove reaction statistics.
Bulk message deletion needs corresponding reconciliation.
Channel deletion can leave unrelated historical records.
Decrement and zero-count cleanup occur as separate statements.
Historical scans replace data while live events may also be updating it.
This affects the reliability of your most popular emoji statistics and can gradually increase storage.

I would add a nonnegative count constraint after checking existing records and ensuring that updates handle the zero case correctly.

ORB-07 — Activity records currently assume a single guild
Severity: Low to medium

Several operational tables identify users or messages without a guild identifier.

Discord user and message IDs are globally meaningful, and the application currently has a designated guild.

That makes the current approach workable.

However, member-activity meaning and retention are guild-specific. If you ever expand Orbot beyond the current server, the schema will need reconsideration.

For the current application, establish a policy for departed members and obsolete activity.

ORB-08 — Custom voice channel behavior
Severity: Medium, configuration-dependent

Custom rooms inherit category permissions and add channel management permissions for the room owner.

The implementation also has a fallback when Discord refuses some permission changes.

Verify that the resulting effective room permissions match your expectations, especially when:

The hub has different permissions from its category.
The category is private.
The owner has existing permissions or restrictions.
Orbot loses a required permission.
The parent category changes after room creation.
For LFG rooms, reconsider automatically moving connected members from unrelated voice channels without an individual confirmation or an explicit opt-in preference.

ORB-09 — Greeting and custom room settings can overwrite simultaneous edits
Severity: Low to medium

The greeting switch loads the existing message, changes the switch and writes the complete settings object.

The message editor loads the current switch, changes the message and writes the complete object.

Two edits occurring close together can preserve an outdated value.

Use atomic updates of individual settings or a versioned settings record.

Apply the same review to concurrent custom room word changes.

9. Recently added website features
9.1. Free games
Relevant commits: 69283ec, 37c3904

Relevant files:

Free games page
FREE-01 — Euro prices are displayed as dollars without conversion
Severity: Medium — Confirmed correctness issue

This is a specific example of an AI-generated implementation appearing to satisfy a visual requirement while failing the underlying data requirement.

The loot scraper extracts a numeric euro price and places a dollar sign in front of that numeric value.

The source comments acknowledge this approximation.

The displayed value therefore does not necessarily represent either the converted US price or the game's actual US retail price.

I recommend maintaining explicit currency metadata.

Use the game's verified US-store price where available. Otherwise display the original currency or clearly identify a converted estimate.

FREE-02 — Expired offers can remain visible through stale cache fallback
Severity: Medium

The cache intends to preserve availability during provider outages.

Free game offers are unusually sensitive to time.

An expired giveaway should not continue being advertised as currently claimable merely because the most recent valid data remains cached.

Apply an expiration check when constructing the final display model.

FREE-03 — A listed price is insufficient evidence of a permanent free game
The feed filtering relies partly on whether an offer includes a price.

This is a useful heuristic. It cannot reliably distinguish:

Permanent ownership.
Free weekends.
DLC.
Promotional items.
Subscription-dependent offers.
Trials.
Store the offer classification separately from price.

FREE-04 — Title normalization is too aggressive
The deduplication implementation removes characters outside a narrow ASCII range.

That can incorrectly merge titles that differ in meaningful punctuation, editions or non-English characters.

Prefer stable store product identifiers where possible.

Use Unicode-aware title normalization as a secondary fallback.

FREE-05 — Newly available indicators can be misleading after provider failures
The local-storage implementation compares the current list with the prior visit.

If an individual feed temporarily fails and later returns, previously available games can appear new again.

Preserve per-provider availability state and avoid replacing successful historical observations with an incomplete collection.

FREE-06 — External link validation
Several link destinations originate directly from third-party feed data.

Establish an explicit policy for permitted external URL schemes and intended destinations. Continue using appropriate external-link protections.

9.2. GTA weekly updates
Relevant commits: ab2bf26, d9141c8, 7a830f6, e964a44

This feature is more carefully implemented than many of the other integrations.

Positive findings
Multiple information sources.
Current weekly-window validation.
Platform fallback.
Failure cooldowns.
Explicit timeouts.
Preservation of prior successful data.
Dedicated regression tests.
Recognition of extended weekly rotations.
Handling of temporarily unavailable supplementary data.
I ran the existing weekly-update assertions using isolated fixtures. They passed.

GTA-01 — Cold-load latency can be substantial
Severity: Medium

The feature can involve:

Two published weekly information sources.
A location catalog.
Six daily location feeds.
The GTA rotation API.
A supplementary weekly article.
An optional HSW location lookup.
Most operations are cached and several run in parallel.

However, the initial weekly information lookup is awaited before another group of operations can complete.

Some individual timeout budgets are 4.5–5 seconds. Platform fallback and supplementary article discovery can involve sequential requests.

A cold request during service degradation can therefore take many seconds.

Recommendation
Establish an overall page-response budget.
Refresh predictable weekly information in the background.
Serve the most recent valid weekly data immediately.
Load optional supplementary sections independently.
Display a last-updated indicator when appropriate.
Add integration fixtures for missing headings, changed article formats and incomplete location data.
GTA-02 — External HTML parsing requires continuous regression coverage
Your GTA scraping code relies on particular formatting and wording supplied by external websites.

This is inherently fragile.

The current tests are a good beginning. Extend them with saved representative fixtures for different weekly article layouts and failure conditions.

GTA-03 — Vehicle checklist state
The Svelte checker identified a captured initial data value in the vehicle checklist.

This may be deliberate because the checklist also uses persistent local state.

Verify that a client-side navigation or invalidation cannot leave the displayed checklist inconsistent with the server-supplied state.

9.3. Pogotron
Relevant commits: 4a410dc, b67c480

Relevant files:

Pogotron.svelte
Database verification
I analyzed the seed data in migration 016.

Metric	Result
Seeded clips	223
Unique domain and token combinations after cleanup	223
Duplicate combinations	0
Original tokens containing surrounding whitespace	4
Migration 020 addresses the whitespace issue.

The existing table design is appropriate. No additional index stands out as necessary for a library of this size.

POGO-01 — Reactivation incorrectly assumes confirmation succeeded
Severity: Medium — Confirmed code issue

The administrative reactivation action enables a clip before validating the submitted working source.

It then calls the confirmation function without checking whether confirmation succeeded.

The resulting audit information can claim a working source was confirmed even when the validation failed.

Validate the source first and update the clip status and confirmed URL together.

POGO-02 — Source discovery can produce considerable request volume
The Reddit fallback generator creates seven resolutions, two file-extension variations and two naming formats.

That produces as many as 28 fallback addresses, in addition to manifest discovery and advertised sources.

There are sensible timeout and batching controls.

However, repeating discovery for an unavailable video across multiple visitors can create unnecessary network traffic.

Cache verified sources and temporary failures separately.

POGO-03 — Response status classification
Some access-denied responses can indicate rate limiting, delivery restrictions or temporary provider policies.

Treating these responses as permanent evidence that media is gone may disable valid clips.

Use a distinction between:

Confirmed unavailable.
Temporarily inaccessible.
Provider unavailable.
Invalid media.
Working.
9.4. Warframe
The Warframe integration issues five parallel requests.

The current implementation shares a timeout and distinguishes essential feeds from some optional feeds.

The main concern is that a failed optional HTTP response can become an empty array or null property in a newly successful combined cache entry.

That can replace previously valid information.

Cache the independent feed results separately or merge failed sections with recent verified values.

Display the last successful refresh time when information is outdated.

9.5. WoW APIs
The known-character validation is a particularly useful defensive control.

Some of the remaining endpoints accept supplementary identifiers, including achievement categories, with less restrictive validation than the main character identity.

I would validate category IDs against the known achievement catalog and apply per-service request budgets.

This also reduces unnecessary negative-cache growth.

The WoW integration should establish a consistent policy for when a missing response replaces a previous success. At present, some failures create negative entries where useful stale information may already exist.

9.6. Live activity and SSE
The shared activity refresh mechanism is a good architectural decision.

It prevents every connected visitor from independently triggering a complete Steam and Discord refresh.

Remaining improvements:

Establish a maximum concurrent client count.
Track connected-client metrics.
Ensure slow consumers cannot accumulate unbounded pending data.
Minimize work when the feature is not visible.
Confirm reconnection does not create duplicate subscriptions.
9.7. Tribes map guides
Latest commit: 143fd2f

I verified that all 36 configured maps have corresponding guide files.

The implementation uses a build-generated collection of recognized Markdown resources and returns plain text with appropriate response headers.

The guides contain approximately 5.34 MiB of source Markdown combined.

The loading approach is reasonable.

I would retain explicit checks ensuring that generated guides contain only intended public game data and never include development machine information or private source material.

10. Three-dimensional graphics and WebGL performance audit
This section is where I found some of the most actionable improvements.

There are several distinct performance costs that should be measured independently:

Downloading assets.
Decoding images and parsing geometry.
Compiling shaders.
Generating procedural textures.
Allocating GPU memory.
Updating CPU-side simulation.
Uploading changing vertex and texture data.
Executing graphics commands.
Compositing canvases into the final page.
A feature can perform poorly in any one of these areas even when its shader code appears relatively simple.

10.1. Asset transfer measurements
I measured the actual local source assets, compared them with the existing compiled static output, and calculated the effect of additional compression.

The following values use MiB, where one MiB is 1,048,576 bytes.

Scene or asset collection	Raw assets	Existing build with available Brotli	With additional gzip compression of binary geometry
Palia water background	8.983	8.983	8.983
Valheim scene	4.069	4.069	3.369
Tribes average map	4.991	4.947	2.776
Tribes Broadside	5.425	5.381	2.999
Tribes Valhalla	5.453	5.409	2.997
Tribes Raindance	5.262	5.216	2.995
Tribes Crisscross	5.070	5.026	2.968
Tribes Scarabrae	5.987	5.943	3.328
Tribes Anthill	6.674	6.630	3.399
Tribes armor demonstration	3.138	1.004	1.004
Tribes download catalog	0.511	0.041	0.041
Optional Broadside recording	3.982	0.647	0.647
These totals cover the identified scene data, texture sheets and specified supporting assets. They exclude unrelated page images, music, network headers and conditional third-party resources.

The existing compiled output contained no precompressed .bin files.

Your production edge might apply additional compression. Verify the actual response encoding before making deployment changes.

Estimated complete Tribes page scene cost
The main Tribes page mounts the map, independent armor demonstration and download catalog.

Scenario	Existing packaged asset estimate	Additional geometry compression
Average map with armor and catalog	5.992 MiB	3.821 MiB
Broadside with armor and catalog	6.426 MiB	4.044 MiB
Broadside with recording, armor and catalog	7.073 MiB	4.691 MiB
Anthill with armor and catalog	7.675 MiB	4.444 MiB
The average potential saving from compressing geometry is approximately 2.17 MiB per cold Tribes map load.

Existing JavaScript and CSS build
I also examined the existing Vite build manifest.

Client bundle	Raw JavaScript/CSS	Available Brotli estimate
Shared application shell	473 KiB	120 KiB
Elite including shell	574 KiB	154 KiB
Free games including shell	544 KiB	143 KiB
Palia including shell	491 KiB	126 KiB
Tribes including shell	754 KiB	206 KiB
Valheim including shell	533 KiB	139 KiB
WoW including shell	787 KiB	203 KiB
These are static dependency estimates from the already-existing build.

The existing Orbital Velocity build predates your current uncommitted renderer changes. I excluded it from this comparison.

Its current implementation generates most graphics procedurally. The seven local tuning JSON files total approximately 11.8 KiB before compression. The principal cost is now browser-side generation and rendering.

The WoW viewer depends on externally selected character assets, equipment and scripts. Its total transfer size requires browser network measurements against representative characters.

11. Orbital Velocity performance
Severity: High — Largest rendering optimization opportunity

Relevant files:

GameCanvas.svelte
I understand that this feature is undergoing active development. Several findings arise specifically because development comparison objects are currently included in the systems.

OV-01 — Comparison planets dramatically increase rendering work
Severity: High

The Home system currently contains Orb Prime and eight additional test planets.

One of those objects is a ringed giant with:

Radius of 600 world pixels.
Ring outer radius of 2.25 planet radii.
An additional drawing margin.
Rendering resolution multiplied by the device pixel ratio.
Its rendering surface is approximately:

Device pixel ratio	Offscreen dimensions	Pixels	Minimum RGBA8 color storage
1	2,736 × 2,736	7.49 million	28.6 MiB
2	5,472 × 5,472	29.94 million	114.2 MiB
3	8,208 × 8,208	67.37 million	257.0 MiB
These numbers describe one color surface. Additional browser, graphics-driver and compositing allocations can increase actual memory consumption.

I tested all 360 starting angles
I executed the current planet-generation and drawing logic using simulated WebGL calls, with the actual system definitions and 360 evenly spaced starting positions.

The ringed comparison planet entered the rendering path at all 360 positions.

This occurred at every tested resolution.

I then repeated the same simulation using an in-memory comparison containing Orb Prime without the eight test planets.

No project files were modified.

Viewport	Current median planetary draw area per frame	Orb Prime alone	Reduction
1280 × 720, DPR 2	112.02 million pixels	22.20 million	80.2%
1920 × 1080, DPR 1	30.69 million pixels	5.55 million	81.9%
390 × 844, DPR 3	252.93 million pixels	49.94 million	80.3%
These figures represent the combined nominal drawing surface area submitted for planetary passes. Fragment rejection, graphics-driver optimizations and actual shader execution determine the final GPU cost.

They are still strong evidence that the comparison planets are materially affecting normal rendering.

Recommendation
Move the comparison planets and stations into a dedicated development system that is only generated when explicitly selected.

For the normal planetary renderer:

Restrict rendering to the visible portion of large objects.
Cap offscreen canvas dimensions.
Scale resolution according to the visible object area.
Query the supported WebGL implementation limits.
Provide a lower resolution tier for integrated graphics.
Avoid retaining a maximum-sized canvas indefinitely after leaving a large object.
This is the first performance change I would make.

OV-02 — Procedural planet generation is expensive
Severity: High

I executed the planet renderer's startup logic with instrumented graphics calls.

Metric	Current Home system	Ashfall	Home without comparison planets
Planets	9	1	1
Shader programs requested by planet renderer	19	8	8
Cube-map face drawing operations	174	24	24
Bake target pixels processed	20.84 million	6.29 million	6.29 million
Generated cube-map memory retained	78 MiB	24 MiB	24 MiB
Estimated peak cube-map memory during generation	82 MiB	32 MiB	32 MiB
Scheduled generation pauses	88	13	13
The texture-memory values account for the requested formats and mipmap storage. They exclude unrelated render targets.

Removing the comparison planets from ordinary gameplay would reduce the current Home system's retained planet texture memory by approximately 54 MiB.

It would also eliminate 150 cube-face generation operations.

Expensive individual shaders
The most significant procedural shader workloads are:

Feature	Current work estimate
Cratered rock	Approximately 432.5 million crater-distance iterations
Home lava world	Approximately 82.6 million plate-distance iterations
Ashfall lava planet	Approximately 352.3 million plate-distance iterations
Large gas planet	Approximately 264.2 million explicit flow texture lookups before additional calculations
These figures come from the actual configured texture sizes, number of cube faces and shader loop bounds.

They describe generation workloads. They are not repeated every ordinary animation frame.

Recommendations
Generate visible planets first.
Generate distant objects on demand.
Provide 128, 256 and 512 resolution tiers.
Use a low-resolution initial texture followed by a higher-resolution replacement.
Cache generated textures by immutable rendering recipe.
Reduce crater and plate sampling through spatial grouping.
Reduce gas-flow iterations on lower quality settings.
Consider pregenerated textures for fixed, frequently visited planetary appearances.
Your existing approach of baking complex surface characteristics and subsequently rotating the resulting textures is fundamentally sensible.

The biggest issue is generating too much of the system before it is needed.

OV-03 — Duplicate system resources remain allocated after jumping
Severity: High

The renderer keeps an active system and a spare system to facilitate smooth transitions.

That is useful for returning to previously visited systems.

However, each system contains independent:

Planet renderer.
Asteroid renderer.
Station renderer.
Generated sky.
Texture collections.
Geometry buffers.
The current Home and Ashfall systems together retain approximately 102 MiB of generated planet cube maps.

The station renderer simulation also measured approximately:

System	Station models	Vertex buffer allocations
Home	1	0.75 MiB
Ashfall	10	25.24 MiB
This excludes:

Planet drawing canvases.
Station drawing canvases.
Asteroid geometry.
Ship geometry.
Effect buffers.
Hyperspace buffers.
Browser graphics backing stores.
Temporary generation targets.
Decoded images and CPU-side geometry.
The implementation can maintain approximately six persistent WebGL contexts during ordinary gameplay and approximately nine while two systems remain allocated, depending on initialized resources. The procedural nebula generation introduces additional temporary work.

Recommendation
Introduce an explicit graphics memory budget.

I would consider the following starting targets, subject to real hardware testing.

Device class	Proposed graphics resource budget
Low-power mobile	64–96 MiB
Integrated desktop graphics	128–192 MiB
Dedicated desktop graphics	256–384 MiB
These are suggested budgets for this feature's controlled resources, not guaranteed hardware capabilities.

Only retain spare-system resources when the current device can afford them.

OV-04 — Ship and station rendering are oversampled
Severity: Medium to high

Both renderers combine:

Device pixel ratio.
A supersampling factor of two.
Antialiasing.
A two-times increase in linear resolution creates four times as many pixels.

On a DPR 2 display, the extra supersampling can produce sixteen times as many pixels as the original CSS resolution before considering antialiasing behavior.

Small ships may benefit visually from this. Large stations and zoomed previews should have independent limits.

Existing development measurements
Your 
orbital-velocity.md
 already contains informative benchmarks from your development machine.

Existing development benchmark	Reported frame cost
200 thrusting ships and 12,000 extra effect particles	Approximately 1.7 ms for effects
10 ship hulls	Approximately 2.5 ms
50 ship hulls	Approximately 10 ms
200 ship hulls	Approximately 42 ms
These are your previously documented measurements.

They support the conclusion that individually rendering and copying ship hulls is considerably more expensive than your batched effects implementation.

Recommendation
Cull ships outside the visible area before rendering their hulls.
Render all visible ships to a shared graphics surface where practical.
Group identical meshes.
Reduce supersampling on distant ships.
Retain high-quality rendering for the player's ship and close inspections.
The radar should continue representing distant ships without requiring their full hulls to be rendered.

OV-05 — Reversed smoothstep calls in shaders
Severity: Medium — Confirmed portability issue

This is an especially important shader correctness finding.

The GLSL specification defines the behavior of smoothstep only when the first boundary is smaller than the second. Reversed or equal boundaries produce undefined results. 

I identified twelve calls with visibly reversed numeric constants across the graphics source.

File	Confirmed constant-bound cases
planetBakes.ts
8
hyperspace.ts
2
shipRenderer.ts
1
Valheim scene.ts
1
There are additional calls with calculated boundaries that require the same review.

Affected visual features include:

Gas giant storms.
Atmospheric transitions.
Crater coloration.
Lava cracks.
Ice cracks.
Hyperspace streaks.
Ship shading.
Valheim terrain blending.
These can appear perfectly acceptable on one graphics driver and produce different results elsewhere.

The conventional descending-transition expression is:

1.0 - smoothstep(lowerEdge, upperEdge, value)
Review every descending interpolation using that rule and compare the output against your intended appearance.

This is a plausible explanation for some cross-device shader inconsistencies. It does not establish the cause of every visual problem you have encountered.

OV-06 — Planet editing can become stuck after a failed regeneration
Severity: Medium

planetRenderer.ts
 — follow, line 170

The planet regeneration code sets a flag indicating that a replacement is being generated.

If regeneration fails, the exception is logged. The original rendering record can retain its in-progress flag.

Subsequent changes may therefore be ignored.

The station implementation already demonstrates a more reliable cleanup approach through a finally block.

Apply equivalent cleanup to planet regeneration.

Also ensure temporary resources are released when regeneration fails partway through.

OV-07 — Context loss and graphics initialization
Your graphics code contains several deliberate context disposal paths. The afterPaint() cleanup and background shader compilation work represent good engineering decisions.

I did not find comprehensive WebGL context-loss and restoration handlers across the application.

This is increasingly important as the application creates more contexts and allocates larger resources.

Implement a consistent lifecycle:

Detect context loss.
Stop drawing and generating new resources.
Provide a visible static fallback.
Recreate affected programs, buffers and textures when restoration succeeds.
Reduce quality after repeated failures.
Allow the user to disable effects.
Also check framebuffer completeness when allocating floating-point rendering targets.

12. Valheim scene
Overall assessment: Visually ambitious, substantially optimized already, with room for meaningful low-end improvements.

ValheimScene.svelte

The recent performance commit 49155ab introduced several worthwhile optimizations.

Your existing 
Valheim scene documentation
 records these previous measurements on an RTX 3080 Ti.

Resolution	Previous GPU time	Improved GPU time
1440 × 810	1.8 ms	0.5 ms
3840 × 2160	10.2 ms	3.1 ms
Those are encouraging historical benchmarks. They do not establish performance on integrated graphics or mobile devices.

Measured scene complexity
Metric	Value
Geometry and texture files	4.069 MiB
Image sheet	4096 × 2048
Texture layers	31
Individual layer dimensions	512 × 512
Decoded image sheet	32 MiB
Texture array including mipmaps	41.33 MiB
Placed instances	3,186
Model groups	26
Triangles for one complete model pass	Approximately 270,028
Shader programs	11
Shadow texture	2048 × 2048
Instrumented rendering results
I executed your actual render function using the local model metadata and simulated WebGL calls.

Frame type	Drawing calls	Submitted triangles
Ordinary frame	75	559,361
Shadow refresh frame	99	829,341
I repeated the rendering logic at the lowest sampled quality.

The submitted geometry and drawing-call counts remained unchanged.

Your quality reduction is primarily reducing pixel workload and antialiasing cost.

It does relatively little for CPU-side command submissions, geometry processing and the number of rendering passes.

VAL-01 — Minimum quality remains expensive
Severity: Medium to high

The existing quality settings are:

Quality	Resolution scale	MSAA samples
High	0.75	4
Medium	0.55	2
Low	0.40	0
These are useful settings.

However, lower quality still retains much of the graphical pipeline:

Shadow rendering.
Geometry depth pass.
Detailed material shaders.
Particle systems.
Half-resolution mist.
Bloom extraction.
Six bloom blur passes.
Four light-shaft blur passes when active.
Final color grading and compositing.
Estimated graphics memory
At the maximum 1920 × 1080 internal pixel budget with HDR and four-sample antialiasing, the requested framebuffer attachments can account for approximately 132.5 MiB.

Adding estimated shadow and texture-array storage brings the controlled allocation estimate to approximately 190 MiB before other geometry, CPU-side image data and browser overhead.

This is very different from the 4 MiB transfer size.

Recommendation
Introduce independent quality controls.

Effect	High	Medium	Low
Frame target	30	30	20–24
Shadow resolution	2048	1024	512 or disabled
Shadow updates	10 Hz	5 Hz	Static
Bloom blur passes	6	4	0–2
Light shafts	Full	Reduced	Disabled
Mist	Half resolution	Quarter resolution	Reduced or disabled
Particle density	100%	60%	25%
Texture resolution	512	512	256 where practical
HDR	Enabled	Capability-based	Disabled
Reducing both dimensions of a rendering surface has a much larger effect than many individual shader-level optimizations. MDN also recommends smaller rendering buffers as an important WebGL performance control. 

VAL-02 — Animation can permanently stop after a slowdown
Severity: Medium — Reproduced

ValheimScene.svelte
 — keepUp and loop

The adaptive quality logic intentionally stops rendering when even the lowest quality cannot maintain acceptable performance.

I executed the scheduling logic under a simulated sequence of 110 ms frame intervals.

The result:

Test stage	Result
Initial quality	1920 × 1080, four samples
Reduced quality	1152 × 648, zero samples
Sustained slowdown	Animation stopped
Pending animation frames afterward	0
Visibility change	No restart
Simulated recovery at normal frame intervals	No restart
The fallback is intentional. The lack of automatic recovery is the problem.

A temporary slowdown, unrelated background process or graphics contention can leave the animation stopped for the remainder of the page visit.

I recommend a temporary suspension state with a controlled recovery attempt after the page becomes visible or sufficient idle time has elapsed.

Respect reduced-motion preferences independently of this recovery mechanism.

VAL-03 — Initial load and resize can duplicate expensive work
The renderer draws during initial resizing and then subscribes to a resize observer.

The initial observer notification can result in additional framebuffer allocations and rendering, even if the effective size has not changed.

Compare requested width, height and sample count with the current configuration before reallocating.

VAL-04 — Floating-point and multisample support
The renderer checks for floating-point color-buffer support and the maximum sample count.

The available sample counts can vary between rendering formats.

Check support for the actual selected color and depth formats and verify complete framebuffers before considering the scene ready.

Existing strengths
Appropriate 30 FPS target for a stationary decorative scene.
Resolution budget.
Reduced-motion handling.
Background gradient before initialization.
Instanced model rendering.
Cached uniform locations.
Scheduled shadow refresh.
Lower-resolution post-processing.
Resource disposal.
I would keep this renderer. Its architecture is worth improving.

13. Tribes 3D maps and replay system
Overall assessment: Impressive functionality with significant avoidable graphics workload.

Relevant files:

TribesHeader.svelte
Downloads.svelte
13.1. Measured map rendering complexity
I executed the map initialization and initial rendering path for all 36 maps.

Every tested map completed the instrumented rendering logic.

The following results include requested model and terrain draws. They do not include actual GPU timing.

Map	Programs	Draw calls	Submitted triangles	Estimated texture-array storage
Valhalla	4	56	94,221	65.9 MiB
Broadside	3	96	111,831	66.0 MiB
Raindance, initial frame	7	65	108,835	63.7 MiB
Raindance, simulated active bots	7	89	115,376	63.7 MiB
Anthill	3	74	106,812	73.2 MiB
Scarabrae	3	120	207,135	69.2 MiB
Hammerdown	3	53	304,711	67.2 MiB
Crisscross	3	63	419,361	56.0 MiB
Across all 36 maps
Metric	Minimum	Average	Maximum
Drawing calls	32	60.5	120
Submitted triangles	84,885	138,836	419,361
Texture-array memory	46.9 MiB	59.4 MiB	73.2 MiB
Raw scene files	4.078 MiB	4.991 MiB	6.674 MiB
This explains why some maps are likely to perform considerably better than others.

Crisscross submits nearly five times as many triangles as the smallest tested scene.

Scarabrae has almost four times the drawing-call count of Stonehenge.

The two maps represent different optimization problems.

TRIBES-01 — Terrain geometry is substantially more expensive on certain maps
Severity: High for lower-powered devices

The terrain mesh size is derived from the mission layout and visibility distances.

The renderer constructs a large terrain surface and submits the entire terrain mesh for drawing.

Examples:

Map	Terrain triangles alone
Valhalla	80,000
Broadside	91,592
Scarabrae	180,000
Hammerdown	288,800
Crisscross	408,608
Some of this surface lies outside the visible camera area or behind terrain and structures.

Recommendation
Split the terrain into chunks.

Implement:

Camera-frustum checks.
Distance-based levels of detail.
Lower-detail distant geometry.
Reduced terrain reach for compact headers.
Different settings for the expanded player.
Optional occlusion improvements where justified.
The collapsed page header does not require the same distant terrain detail as an expanded interactive replay.

TRIBES-02 — Repeated model placement processing
Severity: Medium

The scene traverses placed models and updates numerous WebGL uniforms for individual objects.

I also observed approximately 393–812 uniform-setting calls across several representative map frames in the simulation.

Some of this is justified by individual model poses, lighting and animation.

Static repeated structures should be grouped where possible.

Prioritize:

Identical static model instances.
Common texture and lightmap bindings.
Visibility testing before pose calculation.
Reusable arrays for repeated uniforms.
Caching values that are constant for the scene.
TRIBES-03 — Animation runs at display refresh rate
Severity: Medium to high

The main drawing loop uses requestAnimationFrame() without an independent target for the collapsed header.

That means a 144 Hz display can request considerably more rendering work than a 60 Hz display.

Using the measured average map geometry:

Frame target	Nominal triangles submitted per second
30 FPS	4.17 million
60 FPS	8.33 million
144 FPS	19.99 million
For Crisscross:

Frame target	Nominal triangles submitted per second
30 FPS	12.58 million
60 FPS	25.16 million
144 FPS	60.39 million
These counts indicate workload, not achievable performance.

Recommendation
State	Suggested target
Collapsed decorative header	24–30 FPS
Expanded replay	60 FPS
Interactive free camera	60 FPS
Low-power mode	20–30 FPS
Offscreen	0 FPS
Reduced motion	Static until explicitly activated
Your intersection observer already provides a useful basis for offscreen suspension.

TRIBES-04 — Additional canvas composition
The renderer draws its WebGL scene onto a separate two-dimensional canvas, then applies a gradient and other compositing operations.

This gives you considerable presentation flexibility.

It also introduces additional full-frame image handling.

The cost is especially relevant when the replay is expanded and DPR is two.

I would investigate moving the gradient into the final graphics pass or applying it using CSS where the existing appearance can be preserved.

TRIBES-05 — Pause behavior
The pause control stops replay time advancement.

The scene clock and animation frame loop can continue operating, including environmental effects and bot simulation where applicable.

Clarify the intended meaning of pause.

If the user expects to pause playback while retaining environmental animation, preserve a low-cost rendering mode.

If the intention is to stop graphics work, render one frame and wait for an explicit change.

TRIBES-06 — Anisotropic filtering is forced to eight
The texture-array initialization uses anisotropic filtering where the extension is available.

The requested value should be limited to the device's supported maximum.

I would consider:

8× on high-quality desktop.
4× on medium.
1× or disabled on low-power devices.
Also avoid setting identical filtering state unnecessarily during repeated initialization.

14. Tribes armor animation
This feature deserves its own section because I was able to quantify an unusually straightforward performance improvement.

ARMOR-01 — More than half of submitted vertex data is unnecessary
Severity: Medium to high — Reproduced

orbArmor.ts
 — lines 543, 701 and 1248

The animation creates a dynamic vertex buffer for the two running characters and another for the temporary effects.

The effects buffer reserves space for multiple solid objects before the glowing effects section.

The data upload covers the reserved solid-object area even when most of it is unused.

Existing data structure
Component	Size
Character vertices	5,223
Character pose buffer	188,028 bytes
Reserved solid effect vertices	11,094
Reserved glowing effect vertices	1,692
Effects buffer allocation	460,296 bytes
Texture array layers	97
Estimated texture memory with mipmaps	32.33 MiB
Simulation results
I executed 3,600 frames of your animation code using a deterministic simulation clock. The first 120 frames were excluded from the reported measurements.

Metric	Average per frame
Vertex data submitted	594,075 bytes
Vertex data referenced by drawing operations	255,138 bytes
Unused submitted vertex data	338,937 bytes
Percentage unnecessary	57.1%
At 60 FPS this represents roughly 19.4 MiB per second of avoidable submitted data.

The simulated JavaScript work, excluding actual GPU execution and browser rendering, measured:

Measurement	Time
Median	0.83 ms
95th percentile	5.46 ms
Maximum observed	11.91 ms
These timings are machine-dependent and should be confirmed in-browser. The buffer upload counts follow directly from the executed code.

Recommendation
Upload only the populated solid range and the populated glowing range.

Alternatively, pack the active effects contiguously before uploading.

Longer term, consider GPU-based skeletal animation for the main characters. I would make the simpler buffer improvement first and measure the remaining cost.

ARMOR-02 — Asset loading occurs before visibility gating
The armor scene begins loading when its component mounts.

The intersection observer is established later in the graphics initialization.

Consequently, visitors can incur the asset download and initialization cost even if they never scroll down to the armor display.

Use an observer outside the expensive initialization function and begin loading when the section approaches the viewport.

ARMOR-03 — Reduced motion and cleanup
The existing implementation includes several good controls:

Reduced-motion support.
Offscreen suspension.
Pointer-listener cleanup.
Buffer and texture deletion.
Animation-frame cancellation.
Preserve these during optimization.

15. Palia water shader and simulation
Severity: High — Especially on mobile

Water.svelte

The Palia implementation is an interesting case because the fragment shader itself is relatively straightforward.

It performs two main texture samples and a small amount of displacement and color arithmetic.

The more substantial workload occurs on the CPU.

PALIA-01 — Portrait mobile devices receive a larger simulation than desktop
The water simulation uses a fixed width of 480 cells.

The number of rows is calculated from the viewport aspect ratio.

This produces the opposite of the desired mobile performance behavior.

Viewport	Simulation dimensions	Cells
1920 × 1080	480 × 270	129,600
1280 × 720	480 × 270	129,600
390 × 844	480 × 1,039	498,720
A portrait mobile display processes approximately 3.85 times as many simulation cells as a conventional desktop display.

The simulation updates wave values, calculates displacement information, writes the resulting RGBA array and uploads the displacement texture.

CPU benchmark
I isolated the existing simulation and displacement-building logic and measured repeated execution using the available Node runtime.

Scenario	Median CPU time	95th percentile
Desktop, 480-column grid	0.82 ms	1.03 ms
Portrait, 480-column grid	4.62 ms	5.04 ms
Portrait, 240-column grid	1.01 ms	1.90 ms
Portrait, 160-column grid	0.45 ms	0.75 ms
These are isolated CPU measurements on the available computer. A phone may produce different results.

Displacement texture upload rate
Scenario	Estimated upload at 60 FPS
Desktop, 480 columns	29.7 MiB/s
Portrait, 480 columns	114.1 MiB/s
Portrait, 240 columns	28.5 MiB/s
A 240-column mobile configuration would eliminate approximately 75% of the current displacement update volume.

Recommendation
Use a maximum cell budget instead of a fixed grid width.

A reasonable initial quality configuration would be:

Device	Simulation budget	Frame target
Desktop high	130,000–180,000 cells	60
Integrated graphics	80,000–120,000 cells	30–45
Mobile	50,000–100,000 cells	30
Low-power mobile	25,000–50,000 cells	20–30
Reduced motion	Static image	0 continuous
I would implement adaptive simulation sizing before considering a completely GPU-based wave simulation.

PALIA-02 — Frame scheduling loses elapsed time
Severity: Medium — Reproduced

The animation accumulates elapsed frame time until its threshold is reached, then resets the accumulator to zero.

That discards remaining elapsed time.

I tested the scheduling function with synthetic display refresh intervals.

Simulated display frequency	Intended maximum	Observed update rate
60 Hz	60 FPS	46.4 FPS
90 Hz	60 FPS	45 FPS
120 Hz	60 FPS	49 FPS
144 Hz	60 FPS	48 FPS
The precise results depend on floating-point timestamp behavior and real browser timing.

The underlying problem is that frame scheduling discards the remainder.

Preserve unused accumulated time, clamp unusually large delays, and establish predictable fixed simulation steps.

This should improve smoothness without increasing the intended maximum frame rate.

PALIA-03 — Late image loading can restart destroyed work
Severity: Medium — Reproduced

The image loading callback begins the animation and attaches event listeners.

The cleanup function cancels existing animation frames and removes listeners, but does not cancel or invalidate the pending image callback.

I simulated leaving the page before the image finished loading.

Simulated component state	Result
Canvas reference retained	Animation frame and two window listeners were registered after cleanup
Canvas reference cleared	The late callback encountered an invalid canvas reference
This can happen more readily because the source image is large.

Recommendation
Use a disposal flag.
Detach image callbacks during cleanup.
Prevent initialization after disposal.
Handle image loading failures explicitly.
Release allocated graphics resources.
Redraw the reduced-motion image after resizing.
PALIA-04 — The background image is unnecessarily large
The background image is:

3840 × 2160.
Approximately 8.98 MiB transferred.
Approximately 31.64 MiB decoded into four-channel pixel storage.
For a heavily tinted, animated page background, the original lossless image is probably delivering much more precision than visitors can perceive.

Generate appropriately sized WebP or AVIF alternatives, subject to visual comparison.

Screen class	Suggested image width
Mobile	768–1280
Standard desktop	1920
Large desktop	2560
High-resolution desktop	3840 when justified
Provide a lightweight background color or gradient that exists before WebGL succeeds.

PALIA-05 — Shader error reporting is incomplete
The shader compilation and linking functions do not verify compilation and program-link status.

Other application renderers already perform these checks.

A failed initialization should immediately fall back to a usable background with an internal diagnostic explaining the graphics failure.

16. Shared graphics and shader effects
16.1. Page header effects
PageHeader.svelte

These effects are primarily Canvas 2D animations. They still contribute considerable graphics work.

I instrumented all 22 effects using a simulated 1200 × 160 header, default density and 60 animation frames.

The following are approximate averages of drawing-context method calls per frame.

Effect	Context calls	Paint operations
Hexes	3,465	385
Knot	3,000	750
Terrain	2,253	32
Contours	1,926	1
Plasma	1,849	1,849
Waves	1,836	12
Planet	1,093	363
Constellation	797	232
Galaxy	754	751
Aurora	744	3
Tunnel	706	22
Dot grid	521	521
Cubes	412	16
Squadron	296	56
Dust	270	90
Grid	185	29
Equalizer	182	182
Copper	160	40
Radar	153	33
Orbits	152	88
Circuit	109	30
Stars	72	72
A context-method count is not a direct performance score. Paths, gradients, memory allocations and mathematical calculations have different costs.

Nevertheless, several effects clearly warrant additional investigation.

Hexes
Repeatedly constructs individual polygon geometry.

Cache reusable geometry and group compatible paths.

Knot
Many separate line segments receive individual paint operations.

Group segments where the visual result permits.

Terrain
The terrain effect repeatedly calculates layered mathematical noise.

Precompute reusable height information or update the underlying geometry less frequently.

Plasma
The effect performs trigonometric calculations across a grid and issues many independent rectangles.

This is one of the strongest candidates for a small fragment shader or a lower-resolution cached image.

Contours
Although painting is batched effectively, substantial computation occurs while constructing the path.

Measure CPU processing independently of the canvas painting time.

General recommendation
Set a default decorative-animation ceiling of 30 FPS.

For inexpensive effects, the visual difference between 30 and 60 FPS in a small decorative header is unlikely to justify doubling the work across every high-refresh-rate display.

The current reduced-motion and offscreen controls are good.

Configuration bug
When every header effect is disabled, the selection process falls back to the entire original effect collection.

A fully disabled configuration should result in no automatically selected effect.

16.2. HeaderFx
HeaderFx.svelte

The animation uses frame-dependent movement and probabilities.

As a result, a high-refresh-rate monitor can change the speed and frequency of visual effects.

The current observer prevents drawing when the header is offscreen, but the animation callback continues requesting frames.

Recommendations:

Use elapsed time for movement.
Convert random event probabilities to time-based rates.
Stop requesting frames while the header is offscreen.
Resume cleanly when visible.
Reconsider whether live event subscriptions need to remain active for an invisible decorative effect.
16.3. Retro Road
RetroRoad.svelte

The implementation already caches portions of the background and uses elapsed time in several places.

I would add:

Explicit offscreen suspension.
Separate background and foreground update budgets.
Reduced-quality settings for expensive scenery.
A maximum internal rendering resolution.
Stable behavior when browser visibility changes.
16.4. Elite Dangerous
ShipWireframe.svelte

EdIntro.svelte

The ship wireframe implementation has useful reduced-motion and intersection-observer behavior.

The introductory animation does not consistently apply the same reduced-motion approach.

Standardize the lifecycle behavior between the two.

16.5. WoW character models
Character.model.svelte

This is your least controllable 3D integration because it depends on an external viewer implementation.

Existing strengths
Static image fallback.
Delayed loading of viewer scripts.
Cancellation of application-controlled network requests.
Viewer cleanup.
Loading-state timeout.
Waiting for the model to settle before displaying it.
Concerns
HD viewing is always requested.
The preliminary WebGL support check creates another graphics context.
The third-party viewer can load substantial character-specific resources.
Viewer scripts are external dependencies.
Character switching can overlap asynchronous initialization.
Reduced-motion users may still receive animated models.
Actual rendering behavior depends on the external viewer's implementation.
I would provide a user preference for static character images and make interactive 3D rendering an explicit lower-powered-device choice.

17. Duplicate static assets
The repository contains approximately 279.92 MiB of static assets.

Category	Approximate size
Audio	137.01 MiB
Images	99.29 MiB
Data	36.61 MiB
Fonts	0.13 MiB
This represents the available asset collection. A typical visitor does not download the entire directory.

I performed byte-for-byte comparisons of same-sized files.

I identified approximately 11.2 MiB of duplicate static assets among files larger than 1 KiB.

The most significant finding is particularly straightforward.

Ten identical Tribes palette texture sheets
Within 
Tribes base shapes
, ten separately named texture sheets contain identical binary data.

Each is 1,149,116 bytes.

Together they occupy approximately 10.96 MiB.

A shared canonical texture would save approximately 9.86 MiB of redundant storage.

Because the current files have different URLs, the browser may also download equivalent data again when visiting maps using different palette names.

Other duplicates
I also found identical files associated with:

Anthill and Citadels terrain tiles.
Blastside and Broadside interior textures.
Bloody Vengeance and Rollercoaster terrain tiles.
Reliquary and Stonehenge terrain tiles.
Two lush-world sky textures.
Older duplicated site images.
Some duplication may be intentional for future asset customization.

Prefer a canonical shared asset with explicit exceptions for palettes that actually differ.

18. Shared graphics architecture recommendation
You currently have substantial graphics functionality spread across multiple independent implementations.

I would introduce a shared, lightweight graphics utility layer.

It need not become a new graphics engine.

Shared responsibilities
Utility	Purpose
Graphics capability detection	Determine available WebGL versions, formats, texture limits and extensions
Quality management	Select resolution, frame rate, sample count and optional effects
Animation scheduling	Handle visibility, reduced motion and elapsed time
Shader compilation	Centralized compile errors and background compilation
Resource tracking	Track buffers, textures, programs and framebuffer allocations
Context lifecycle	Recover from context loss and dispose of interrupted loading
Asset loading	Deduplicate downloads and support cancellation
Performance monitoring	Capture CPU time, GPU time and frame pacing
This would eliminate several classes of repeated mistakes without forcing the actual rendering implementations to become identical.

Better performance measurements
Your existing Orbital Velocity statistics provide useful frame-rate and script-time measurements.

They should be extended to include:

Median frame time.
95th percentile frame time.
99th percentile frame time.
GPU rendering time.
Shader compilation time.
Initial scene readiness time.
Number of drawing calls.
Submitted triangles.
Active graphics contexts.
Estimated texture and framebuffer memory.
Dynamic buffer upload volume.
Long-frame count.
WebGL timer-query extensions can measure graphics execution time without introducing the same pipeline stall as synchronous timing approaches, where supported. 

I would avoid using gl.finish() or synchronous pixel reads as routine production performance instrumentation.

Suggested acceptance targets
Feature	Desktop target	Lower-power target
Decorative page headers	30 FPS	20–30 FPS
Palia water	60 FPS	30 FPS
Valheim	Stable 30 FPS	Stable 20–30 FPS
Tribes collapsed header	30 FPS	20–30 FPS
Tribes expanded replay	60 FPS	30 FPS
Orbital Velocity	60 FPS	30 FPS
Offscreen decorative animation	0 continuous frames	0 continuous frames
For a 60 FPS interactive application, the total frame budget is approximately 16.67 ms.

I would aim for ordinary frames below 12 ms of total work on the target device to leave room for input, browser rendering and occasional processing spikes.

19. Orbital Velocity networking and development tools
GAME-01 — Game WebSocket authorization should follow the application's exposure policy
Severity: Medium before public release

Your current game page and game-token endpoint have local-development restrictions.

The WebSocket upgrade mechanism is attached independently to the Node HTTP server.

I would ensure that the WebSocket registration and handshake enforce the same intended availability policy as the corresponding game.

The current hub does contain several useful protections:

Control	Value
Maximum connections	500
Maximum message size	16 KiB
Authentication timeout	10 seconds
Maximum buffered message threshold	256 KiB
Game token lifetime	5 minutes
Maximum Orbital Velocity players	32
Position update tick	50 ms
Remaining defensive recommendations:

Validate approved browser origins.
Disable unfinished game registrations outside intended environments.
Handle malformed upgrade requests safely.
Ensure suspended or disabled accounts cannot maintain indefinite active game authorization.
Establish per-client connection limits.
Account for WebSocket resource consumption alongside ordinary website traffic.
OWASP recommends explicit WebSocket origin validation and authentication checks during connection establishment. 

GAME-02 — Server position validation is adequate only for the current prototype
Severity: Medium before competitive or persistent gameplay

The server validates numeric types and clamps some position and velocity values.

It also checks system transitions and some ship-class changes.

This is sufficient for a cooperative visual prototype.

Before introducing combat, persistent cargo, purchases, upgrades or other meaningful game state, the server will need authoritative movement and interaction validation based on prior state and elapsed time.

Do not award valuable gameplay outcomes solely from client-reported positions or activity states.

GAME-03 — Repeated message serialization
The server constructs a shared snapshot for a changed system.

It then sends that snapshot separately to individual players through a helper that serializes the message again.

At maximum capacity and a continuously changing single system:

32 players.
20 update ticks per second.
Up to 640 per-recipient message serializations per second.
The existing hub's broadcast implementation demonstrates how identical messages can be serialized once and reused.

Provide equivalent shared serialization for system-specific recipients.

Retain backpressure handling and avoid sending unchanged information unnecessarily.

GAME-04 — Development tuning writes are not atomic
Severity: Medium for development reliability

The tuning endpoints have good direct-local development checks and use application-controlled file destinations.

The reliability concern is that they mutate active in-memory objects before confirming successful persistence.

The ship update also writes several source files sequentially.

A failed save can leave:

The running game using unsaved configuration.
Some configuration files updated and others unchanged.
Concurrent editor requests overwriting each other.
A partially written JSON document.
Use serialized writes, revision checks, temporary replacement files and a consistent commit strategy for multi-file changes.

Keep the previous in-memory state until persistence succeeds.

20. Deployment and operational reliability
DEPLOY-01 — The production environment is a single point of failure
Severity: High for availability

Your deployment documentation describes a production application running through PM2 on a single machine, with Cloudflare Tunnel providing external connectivity.

That architecture can be entirely reasonable for a community website.

The larger concern is the recovery process.

Your documentation indicates that a full machine reboot has not been conclusively tested and that startup automation has previously encountered problems.

I would verify
Application automatic startup after reboot.
Cloudflare Tunnel automatic startup.
Database reconnection following startup ordering changes.
Orbot reconnect behavior.
Scheduled-job initialization.
Recovery following an internet outage.
Recovery following a partial deployment.
Recovery following a failed database migration.
Restoration of authenticator-protection keys.
Restoration from an independent database backup.
A production server that requires manual intervention after an unexpected reboot has a predictable availability weakness.

DEPLOY-02 — Deployment should be atomic
The existing documentation describes an in-place dependency installation, build and process restart.

This increases the consequences of:

A failed dependency installation.
A failed application build.
A partially applied release.
A dependency changing while the existing process is running.
A deployment interruption.
A more reliable deployment would build a new release in isolation, verify it, activate it, perform a health check and retain the previous release for rollback.

Use deterministic lockfile-based installation.

DEPLOY-03 — Package configuration inconsistencies
I found several minor but worthwhile corrections.

Issue	Recommendation
postinstall declared outside scripts	Move it into the intended lifecycle configuration or remove it
prepare suppresses synchronization failures	Surface unexpected setup errors
No standard test script	Establish a consistent test entry point
Broad Node version declaration	Pin and document the production runtime
Test files exist despite older documentation indicating otherwise	Update operational documentation
No complete clean-database smoke test	Add one to release verification
I would avoid a broad dependency modernization project until the deployment process can reliably detect and recover from regressions.

21. AI-generated code quality assessment
This is the area where I would be especially disciplined moving forward.

The greatest concern with the current project is the accumulation of independently reasonable implementations that make different assumptions about shared behavior.

Pattern 1 — Multiple implementations of the same security decision
Examples:

Authentication client address versus analytics client address.
Standard account security versus administrative account changes.
Discord role validation in separate features.
Multiple JSON validation approaches.
Separate permission checks in individual administrative handlers.
Recommendation: Centralize the policy while keeping authorization checks close to the operations they protect.

Pattern 2 — Multiple implementations of similar infrastructure
Examples:

General and WoW caching.
Animation loops.
WebGL shader compilation.
Graphics cleanup.
External fetch timeouts.
Failure cooldowns.
Configuration updates.
These implementations have already begun to diverge.

Pattern 3 — Code comments overstate the guarantees
Examples include:

Movement clamping described as preventing teleportation.
Role permission checks described as guaranteeing notification-only roles.
Analytics exclusions that differ between collectors.
Archived categories described in ways that can be interpreted as private.
Asset-loading behavior described as deferred despite initialization occurring on mount.
Review comments as assertions that should be supported by tests.

Pattern 4 — Successful responses without verified mutations
Examples:

Pogotron source confirmation.
Some administrative actions.
Account deletion audit entries recorded before deletion.
Configuration updates that assume persistence succeeded.
Some Discord operations that mark state complete before external confirmation.
Every important mutation should distinguish:

Successful change.
No change required.
Missing record.
Permission failure.
Concurrent modification.
Temporary external failure.
Pattern 5 — Error handling hides important distinctions
Returning empty arrays or suppressing errors is often appropriate for optional website content.

Problems arise when the same behavior represents all of the following:

A legitimate empty result.
A database failure.
A provider outage.
An authentication failure.
An unexpected API format.
A failed graphics initialization.
Provide structured failure categories and observable fallback states.

Pattern 6 — Very large implementation files
Several features now contain substantial amounts of logic in individual components.

File	Approximate size
Tribes replay scene	2,573 lines
Tribes header	More than 1,300 lines
Valheim scene	Approximately 1,290 lines
Tribes armor renderer	1,279 lines
Page header effects	More than 1,000 lines
Retro Road	More than 1,050 lines
Orbot LFG	More than 800 lines
Orbot client	More than 700 lines
Account popup	More than 670 lines
Large files are not automatically bad. Graphics and shader files often contain substantial embedded source.

The concern is when an AI assistant has to reason simultaneously about initialization, rendering, state transitions, cleanup, network requests, permissions and interface presentation during a small feature edit.

I would extract independent responsibilities incrementally.

For the replay scene, for example:

Asset decoding.
Terrain generation.
Model rendering.
Weather.
Camera management.
Player animation.
Resource lifecycle.
Render pass orchestration.
Do not initiate a wholesale rewrite simply to reduce line counts.

22. Automated testing recommendations
Your existing tests are a useful beginning.

The project needs broader regression coverage to reduce the risk of future AI-generated changes breaking previously corrected behavior.

Highest-priority tests
Area	Required regression
Authentication	Missing, invalid, disabled and provider-only accounts cannot receive authenticated sessions incorrectly
Administrative authorization	Every protected handler is verified against every role
Privilege changes	Old sessions cannot inherit newly granted administrative privileges without fresh authentication
Account recovery	Invalid credentials and mismatched recovery state leave accounts unchanged
Two-factor setup	Concurrent enrollment, expiration, cancellation and session changes
Profile settings	Out-of-order saves preserve the most recent intended privacy choice
Forums	Restricted records are absent across topics, authors, counts and attachments
Orbot roles	Effective permission changes are revalidated
Orbot LFG	Concurrent joins cannot overfill groups
Discord outages	Incomplete external operations recover predictably
Steam screenshots	Removed and private records are reconciled safely
Cache	Expired, null, failed and empty values remain distinguishable
Database migrations	Clean database deployment creates every required object
Graphics	Context loss, disposal during loading and quality recovery
Free games	Currency, expired offers and incomplete provider results
GTA	Weekly boundaries, missing providers and changed source formats
Svelte warnings found
The isolated Svelte check returned 11 warnings.

Source	Warnings
GTA vehicle checklist	3
Tribes download armor canvas	1
WoW character equipment sheet	7
Most concern accessibility semantics and interactive behavior.

The GTA warning about capturing the initial data value is the one I would investigate first for potential application-state implications.

The existing account-security tests should also include the newer viewer role. My expanded permission simulation included it, while portions of the original regression suite still enumerate the earlier role set.

23. Proposed additions to your standing audit instructions
I would append the following requirements to your existing audit checklist. They are provided here without modifying the document.

Database and data integrity
Confirm that the entire application schema can be reproduced from tracked definitions.
Identify tables initialized outside the migration system.
Compare real database indexes with current application query shapes.
Report table size, index size, estimated rows, dead tuples and maintenance history when available.
Identify duplicate columns, cached copies of canonical collections and redundant indexes.
Verify the expected affected-row count of important mutations.
Review read-modify-write operations for concurrent edits.
Document retention and cleanup for every growing table.
Identify repeated full-table processing during startup.
Measure SQL round trips separately from database-internal query work.
Check whether APIs can generate unbounded cache entries.
Verify migrations are compatible with clean installations and existing deployments.
Authorization and privacy
Review administrator self-management separately from managing ordinary accounts.
Require explicit policy for privileged role assignment.
Verify that role changes interact correctly with existing sessions and pending authentication flows.
Reevaluate viewer access whenever new administrative data is added.
Review the actual response objects sent to browsers.
Verify privacy restrictions across indirect views, including profiles, counts, recent activity and exports.
Review external scripts and analytics against sensitive authenticated pages.
Confirm that diagnostic logging implements field-level data minimization.
Discord and third-party integrations
Establish the exact permissions each automated action can grant or exercise.
Revalidate effective permissions when the action occurs.
Review channel-specific overrides separately from server-level roles.
Check duplicate processing during restarts and instance transitions.
Verify external actions and database changes can recover from partial failure.
Document member-data retention.
Confirm deleted external resources are reconciled locally.
WebGL and graphics
Inventory all graphics contexts and rendering surfaces.
Report actual asset sizes and compressed delivery sizes.
Identify byte-identical assets stored under different URLs.
Estimate decoded image, texture, mipmap and framebuffer memory.
Measure drawing calls, submitted geometry and dynamic data uploads.
Separate initialization work from steady-state rendering.
Check shader portability, including interpolation boundaries and unsupported features.
Verify frame scheduling on 60, 90, 120 and 144 Hz displays.
Verify portrait and landscape mobile behavior.
Test reduced motion, offscreen suspension and visibility recovery.
Test disposal at every asynchronous loading stage.
Verify context loss, restoration and failed shader compilation behavior.
Measure performance with integrated graphics and a lower-powered mobile device.
Confirm development comparison assets are absent from normal gameplay.
Ensure every scene has a usable background before initialization and after failure.
AI-assisted development
Compare comments and documented guarantees with the actual code.
Identify duplicated business rules and inconsistent validation.
Detect placeholder or abandoned interfaces that remain publicly available.
Identify silent failures and unconditional success responses.
Review existing tests whenever a related feature changes.
Preserve previously verified security controls during optimization.
Require regression coverage for corrected high-severity findings.
Reevaluate significant newly added features independently of whether the last audit covered their surrounding module.
24. Recommended remediation roadmap
I would divide the work into distinct projects to prevent unrelated changes from interfering with each other.

Phase 1 — Security and privacy
Highest priority

Confirm the deployed forum export and publication policy.
Establish a safe public forum archive.
Sanitize imported forum HTML.
Strengthen sensitive administrative account operations.
Require fresh authentication for privileged account changes.
Prevent privileged assignment to inappropriate account types.
Review Orbot role-granting permissions.
Replace raw Discord event diagnostics.
Restrict external analytics on sensitive pages.
Verify production authentication and SMTP configuration.
Review deployment secrets and recovery procedures.
Phase 2 — Database reliability
Establish complete version-controlled schema definitions.
Collect production table and index statistics.
Establish and test database backups.
Optimize screenshot synchronization.
Reconcile screenshot visibility.
Review gallery indexes and pagination.
Establish analytics retention.
Reduce repeated analytics aggregation.
Establish historical roster processing checkpoints.
Add Orbot cleanup and reconciliation.
Phase 3 — Graphics performance
I would address these in this particular order.

Order	Change	Expected benefit	Complexity
1	Separate Orbital Velocity comparison objects	Very high	Low
2	Cap oversized planetary rendering surfaces	Very high	Medium
3	Correct reversed shader interpolation boundaries	Improved consistency	Low
4	Reduce Palia portrait simulation resolution	Very high on mobile	Low
5	Fix Palia scheduling and cleanup	High	Low
6	Compress binary scene assets	High on slower connections	Low
7	Deduplicate Tribes texture sheets	Moderate	Low
8	Reduce armor buffer uploads	Moderate to high	Low
9	Cap decorative animation frame rates	High on high-refresh displays	Low
10	Add true low-quality Valheim rendering	High on weaker graphics	Medium
11	Implement Tribes terrain chunking and LOD	High on demanding maps	High
12	Consolidate Orbital Velocity rendering contexts	High	High
13	Establish common graphics lifecycle utilities	Long-term reliability	Medium
Phase 4 — Maintainability
Consolidate shared authorization policies.
Standardize external request behavior.
Establish consistent API error responses.
Repair account autosave ordering.
Remove obsolete placeholder interfaces.
Separate complex rendering responsibilities.
Expand automated tests.
Establish deterministic deployments and rollback.
Add performance regression measurements.
25. Final assessment
Would I be comfortable maintaining this codebase?
Yes.

I do not think the project needs a rewrite. There is considerable good engineering already present, particularly in the authentication improvements, SQL parameterization, application-level caching, Discord integration controls and custom graphics systems.

Would I consider it secure enough to stop worrying about automated attacks?
No.

The prior authentication work has addressed several serious classes of mistakes, and I found no obvious direct request-driven SQL injection pattern in the inspected application code. The simulated administrative permission decisions also behaved as expected.

However, no source audit can guarantee that another automated system will find nothing. Deployment configuration, actual stored content, external integrations, browser behavior and runtime authorization all remain important.

Your most important remaining security work concerns what authenticated users and automated services are authorized to do, what information they receive, and how that authority changes over time.

Is your database wasteful?
In particular areas, yes.

The strongest candidates are:

Duplicate Steam screenshot metadata.
Unchanged screenshot records being rewritten.
Gallery queries processing much larger collections than they return.
Repeated historical analytics aggregation.
Full roster snapshot processing.
Orbot records without comprehensive retention.
A potentially redundant email-token index.
The number of tables itself is reasonable. I would retain the separation between authentication, settings, operational records and feature-specific relationships.

Are your shader problems likely to be fixable?
Yes. Several improvements have a strong quantitative basis.

The most significant measurements from this audit are:

Approximately 80% less nominal planetary drawing area in the Orbital Velocity comparison without development planets.
54 MiB less retained planetary texture memory in that same comparison.
57% unnecessary vertex upload volume in the Tribes armor simulation.
Approximately 75% less displacement upload volume with a smaller Palia mobile grid.
Approximately 2.17 MiB of potential average Tribes map transfer savings from geometry compression.
Approximately 11.2 MiB of duplicate static asset storage.
Twelve confirmed reversed constant-bound shader interpolations.
A reproducible permanent animation stop in Valheim's adaptive quality logic.
Those are concrete places to start without sacrificing the visual character of the website.

My overall recommendation is to preserve the current architecture, address the security and privacy findings first, and then optimize the measured graphics and database workloads individually.