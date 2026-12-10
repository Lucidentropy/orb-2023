module.exports = {
	apps: [
		{
			name: 'clanorb',
			script: 'build/index.js',
			env: { HOST: '127.0.0.1', ADDRESS_HEADER: 'x-forwarded-for', XFF_DEPTH: '1', ORIGIN: process.env.ORIGIN || 'https://staging.clanorb.com' },
			node_args: '--env-file=.env'
		}
	]
};
