import json
import urllib.request
import urllib.parse
import urllib.error
import http.cookiejar

BASE = "http://localhost:4200/petclinic/api/"

def check(username, password, admin):
    client = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    def request(path, method="GET", data=None, token=None):
        headers = {} if token is None else {"X-XSRF-TOKEN": token}
        if data is not None:
            headers["Content-Type"] = "application/x-www-form-urlencoded"
        req = urllib.request.Request(BASE + path, data=data, headers=headers, method=method)
        try:
            with client.open(req, timeout=10) as res:
                return res.status, res.read()
        except urllib.error.HTTPError as ex:
            return ex.code, ex.read()
    status, body = request("auth/csrf")
    assert status == 200, (username, status)
    token = json.loads(body)["token"]
    status, _ = request("auth/login", "POST", urllib.parse.urlencode({"username": username, "password": password}).encode(), token)
    assert status == 204, (username, status)
    status, body = request("auth/me")
    assert status == 200 and json.loads(body)["admin"] is admin, (username, status, body)
    assert request("owners")[0] in (200, 404)
    token = json.loads(request("auth/csrf")[1])["token"]
    if not admin:
        assert request("vets/2147483647", "DELETE", token=token)[0] == 403
    assert request("auth/logout", "POST", token=token)[0] == 204
    assert request("auth/me")[0] == 401
    print(username, "OK")

check("admin", "admin123", True)
check("funcionario", "func123", False)
