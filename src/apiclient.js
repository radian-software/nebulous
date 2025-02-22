import { decode as decodeB64 } from "base-64";
import setCookie from "set-cookie-parser";

export default class NebulaClient {
  constructor(emailAddress, password, storage) {
    if (!emailAddress || !password) {
      throw new Error("Email address and password are both required");
    }

    this.emailAddress = emailAddress;
    this.password = password;

    this.storage = storage;

    this.apiToken = "";
    this.apiTokenExpiry = new Date(0);

    this.jwt = "";
    this.jwtExpiry = new Date(0);

    this.needToReadStorage = true;
    this.needToWriteStorage = false;
  }

  async _raiseForStatus(resp, when) {
    if (!resp.ok) {
      let err = `Got status ${resp.status} ${desc}`;
      try {
        err += ": " + JSON.stringify(await resp.json());
      } catch (err) {
        //
      }
      throw new Error(err);
    }
  }

  async authenticate(check = false) {
    if (this.needToReadStorage) {
      try {
        const data = JSON.parse(await this.storage.read());
        let apiTokenExpiry = new Date(parseInt(data.apiTokenExpiry));
        if (!isNaN(apiTokenExpiry)) {
          this.apiToken = `${data.apiToken}`;
          this.apiTokenExpiry = apiTokenExpiry;
        }
        let jwtExpiry = new Date(parseInt(data.jwtExpiry));
        if (!isNaN(jwtExpiry)) {
          this.jwt = `${data.jwt}`;
          this.jwtExpiry = jwtExpiry;
        }
      } catch (err) {
        console.log(err);
      }
      this.needToReadStorage = false;
    }
    const gracePeriod = 60 * 1000;
    if (new Date() - this.apiTokenExpiry > gracePeriod) {
      const resp = await fetch("https://nebula.tv/auth/login/", {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          email: this.emailAddress,
          password: this.password,
        }),
      });
      await this._raiseForStatus(resp, "when making /auth/login request");
      const apiToken = `${(await resp.json()).key}`;
      if (apiToken.length === 0) {
        throw new Error("Got empty API token");
      }
      let apiTokenExpiry = new Date(NaN);
      for (const cookie of setCookie.parse(
        setCookie.splitCookiesString(resp.headers.get("set-cookie")),
      )) {
        if (cookie.name !== "nebula_auth.apiToken") {
          continue;
        }
        if (cookie.value !== apiToken) {
          throw new Error(
            "Mismatch between response body and cookie for API token",
          );
        }
        apiTokenExpiry = cookie.expires;
        break;
      }
      if (isNaN(apiTokenExpiry)) {
        throw new Error(
          "Failed to find nebula_auth.apiToken set-cookie header",
        );
      }
      if (new Date() - apiTokenExpiry > gracePeriod * 2) {
        throw new Error("Got API token that is already about to expire");
      }
      this.apiToken = apiToken;
      this.apiTokenExpiry = apiTokenExpiry;
      this.needToWriteStorage = true;
    }
    if (new Date() - this.jwtExpiry > gracePeriod) {
      const resp = await fetch(
        "https://users.api.nebula.app/api/v1/authorization/",
        {
          method: "POST",
          headers: {
            authorization: `Token ${this.apiToken}`,
          },
        },
      );
      await this._raiseForStatus(
        resp,
        "when making /api/v1/authorization request",
      );
      const jwt = `${(await resp.json()).token}`;
      let [jwtHeader, jwtInfo, _] = jwt.split(".");
      jwtHeader = JSON.parse(decodeB64(jwtHeader));
      jwtInfo = JSON.parse(decodeB64(jwtInfo));
      if (jwtHeader.typ !== "JWT") {
        throw new Error("Got unexpected JWT format");
      }
      if (jwtInfo.is_anonymous) {
        throw new Error("Got JWT for anonymous user");
      }
      if (!jwtInfo.is_subscribed) {
        throw new Error("Got JWT for non-subscribed user");
      }
      if (jwtInfo.user_email !== this.emailAddress) {
        throw new Error("Got JWT for wrong user account");
      }
      const jwtExpiry = new Date(jwtInfo.exp * 1000);
      if (isNaN(jwtExpiry)) {
        throw new Error("Failed to parse JWT expiry date");
      }
      if (new Date() - jwtExpiry > gracePeriod * 2) {
        throw new Error("Got JWT that is already about to expire");
      }
      this.jwt = jwt;
      this.jwtExpiry = jwtExpiry;
      this.needToWriteStorage = true;
    }
    if (check) {
      const resp = await fetch(
        "https://content.api.nebula.app/categories/?page_size=1",
        {
          headers: {
            authorization: `Bearer ${this.jwt}`,
          },
        },
      );
      await this._raiseForStatus(resp, "when validating JWT");
      if (!(await resp.json()).results) {
        throw new Error(
          "Got unexpected response structure when validating JWT",
        );
      }
    }
    if (this.needToWriteStorage) {
      await this.storage.write(
        JSON.stringify({
          apiToken: this.apiToken,
          apiTokenExpiry: this.apiTokenExpiry.valueOf(),
          jwt: this.jwt,
          jwtExpiry: this.jwtExpiry.valueOf(),
        }),
      );
      this.needToWriteStorage = false;
    }
  }

  async getWatchLaterList() {
    this.authenticate();
    const resp = await fetch(
      "https://content.api.nebula.app/user_playlists/watch-later/video_episodes/?include=engagement&orering=-added_to_playlist",
      {
        headers: {
          authorization: `Bearer: ${this.jwt}`,
        },
      },
    );
    this._raiseForStatus(resp, "when fetching watch later playlist");
  }

  teardown() {
    // TODO
  }
}
