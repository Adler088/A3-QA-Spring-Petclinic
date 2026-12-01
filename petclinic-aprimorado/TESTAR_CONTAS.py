import json
import secrets
import urllib.request
import urllib.error
import urllib.parse
import http.cookiejar

BASE = 'http://localhost:4200/petclinic/api/'
jar = http.cookiejar.CookieJar()
client = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))

def call(path, method='GET', body=None, csrf=True, form=False):
    headers = {}
    if body is not None:
        if form:
            data = urllib.parse.urlencode(body).encode()
            headers['Content-Type'] = 'application/x-www-form-urlencoded'
        else:
            data = json.dumps(body).encode()
            headers['Content-Type'] = 'application/json'
    else:
        data = None
    if csrf and method != 'GET':
        status, token = call('auth/csrf')
        assert status == 200, status
        headers['X-XSRF-TOKEN'] = token['token']
    request = urllib.request.Request(BASE + path, data=data, headers=headers, method=method)
    try:
        response = client.open(request, timeout=20)
    except urllib.error.HTTPError as exc:
        response = exc
    with response:
        raw = response.read()
        try:
            parsed = json.loads(raw) if raw else None
        except ValueError:
            parsed = None
        return response.code, parsed

def expect(actual, expected, title):
    assert actual == expected, f'{title}: expected {expected}, got {actual}'
    print('PASS:', title)

print('Run only on a test database. This creates one persistent staff account.')
status, setup = call('auth/setup')
expect(status, 200, 'Setup endpoint')
if setup['firstAccount']:
    raise SystemExit('Create your administrator account before this test, so no test account becomes administrator.')
name = 'qa_' + secrets.token_hex(5)
password = secrets.token_hex(3)
new_password = secrets.token_urlsafe(24)
payload = {'username': name, 'password': password}
expect(call('owners')[0], 401, 'Unauthenticated data blocked')
expect(call('auth/register', 'POST', payload, csrf=False)[0], 403, 'CSRF required')
expect(call('auth/register', 'POST', {**payload, 'password':'short'})[0], 400, 'Short password rejected')
status, account = call('auth/register', 'POST', payload)
expect(status, 201, 'Registration')
expect(account['admin'], False, 'New account is staff')
expect(call('auth/register', 'POST', payload)[0], 409, 'Duplicate username rejected')
expect(call('auth/login', 'POST', {'username': name, 'password': password}, form=True)[0], 204, 'Login')
expect(call('auth/me')[1]['admin'], False, 'Staff permission')
expect(call('vets/1', 'DELETE')[0], 403, 'Staff cannot delete records')
expect(call('auth/logout', 'POST', {})[0], 204, 'Logout')
expect(call('auth/reset', 'POST', {'username':name,'recoveryCode':'wrong','password':new_password})[0], 400, 'Invalid recovery code')
status, reset = call('auth/reset', 'POST', {'username':name,'recoveryCode':account['recoveryCode'],'password':new_password})
expect(status, 200, 'Reset password')
expect(reset['recoveryCode'] != account['recoveryCode'], True, 'Recovery code rotated')
expect(call('auth/reset', 'POST', {'username':name,'recoveryCode':account['recoveryCode'],'password':password})[0], 400, 'Old recovery code unusable')
expect(call('auth/login', 'POST', {'username':name,'password':password}, form=True)[0], 401, 'Old password rejected')
expect(call('auth/login', 'POST', {'username':name,'password':new_password}, form=True)[0], 204, 'New password accepted')
expect(call('auth/logout', 'POST', {})[0], 204, 'Logout after reset')
print('Test account:', name, '(remove from test database when done)')
