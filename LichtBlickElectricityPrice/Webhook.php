<?php
declare(strict_types=1);
require_once __DIR__ . '/../libs/SystemPortalNavigation.php';


trait LichtBlickElectricityPriceWebhook
{
    private const WEBHOOK_CONTROL = '{015A6EB8-D6E5-4B93-B496-0D3F77AE9FE1}';
    private const PORTAL_VAULT = '{7C5A3841-3F7B-4D2A-9E1C-5B6D8F9A0E12}';
    private const NATIVE_BACKEND = '{52165EDD-B2C0-40EC-8A59-42A97319B6E2}';
    private const NATIVE_FRONTEND = '{8D6AE8F7-EA3A-4513-AA14-C3F9613B0E83}';
    private const SYSTEM_PORTAL = '{922E5A10-A048-463D-A973-97B4BBD9096B}';

    private function webPath(): string
    {
        return '/hook/lichtblick_' . $this->InstanceID;
    }

    private function webOrigin(string $url): string
    {
        $parts = parse_url($url);
        if (!is_array($parts) || ($parts['scheme'] ?? '') !== 'https'
            || empty($parts['host']) || isset($parts['user']) || isset($parts['pass'])
            || isset($parts['query']) || isset($parts['fragment'])
            || !in_array($parts['path'] ?? '', ['', '/'], true)) return '';
        return 'https://' . strtolower($parts['host'])
            . ((int)($parts['port'] ?? 443) === 443 ? '' : ':' . $parts['port']);
    }

    private function webVault(): int
    {
        $selected = $this->ReadPropertyInteger('VaultInstanceID');
        if ($selected < 0) return 0;
        $candidates = $selected > 1 ? [$selected] : IPS_GetInstanceListByModuleID(self::PORTAL_VAULT);
        $eligible = [];
        foreach ($candidates as $id) {
            $id = (int)$id;
            if (!IPS_InstanceExists($id)) continue;
            try {
                if (strtoupper((string)IPS_GetInstance($id)['ModuleInfo']['ModuleID']) !== self::PORTAL_VAULT
                    || IPS_GetProperty($id, 'PortalEnabled') !== true
                    || $this->webOrigin((string)IPS_GetProperty($id, 'PortalOrigin')) === '') continue;
                $eligible[] = $id;
            } catch (Throwable $e) { continue; }
        }
        return count($eligible) === 1 ? $eligible[0] : 0;
    }

    private function webSecretsConnection(?int $selected = null): ?array
    {
        $selected ??= $this->ReadPropertyInteger('VaultInstanceID');
        if ($selected < 0) return null;
        if ($selected > 1) return $this->webVaultCandidate($selected);

        $eligible = [];
        $native = function_exists('SECB_IsNativePortalAuthenticatedWithContext') && function_exists('SECB_GetNativePortalLoginURL')
            ? IPS_GetInstanceListByModuleID(self::NATIVE_BACKEND) : [];
        $legacy = function_exists('SEC_IsPortalAuthenticated') || function_exists('SEC_GetReplacementInfo')
            ? IPS_GetInstanceListByModuleID(self::PORTAL_VAULT) : [];
        $candidates = array_merge($native, $legacy);
        foreach ($candidates as $id) {
            $vault = $this->webVaultCandidate((int)$id);
            if ($vault !== null) $eligible[$vault['backend'] ?: $vault['id']] ??= $vault;
        }
        return count($eligible) === 1 ? reset($eligible) : null;
    }

    private function webVaultCandidate(int $id): ?array
    {
        try {
            if (!IPS_InstanceExists($id)) return null;
            $module = strtoupper((string)(IPS_GetInstance($id)['ModuleInfo']['ModuleID'] ?? ''));
            if ($module === self::PORTAL_VAULT && !function_exists('SEC_GetReplacementInfo')) {
                if (!function_exists('SEC_IsPortalAuthenticated') || IPS_GetProperty($id, 'PortalEnabled') !== true
                    || $this->webOrigin((string)IPS_GetProperty($id, 'PortalOrigin')) === '') return null;
                return ['id'=>$id, 'backend'=>0];
            }

            if ($module === self::NATIVE_BACKEND) {
                $backend = $id;
            } elseif ($module === self::PORTAL_VAULT && !IPS_HasChanges($id)) {
                $info = json_decode(SEC_GetReplacementInfo($id), true, 32, JSON_THROW_ON_ERROR);
                $backend = $info['backend'] ?? 0;
                if (($info['engine'] ?? '') !== 'native-only' || ($info['ready'] ?? false) !== true
                    || !is_int($backend) || $backend <= 0 || $backend === $id || !IPS_InstanceExists($backend)
                    || strtoupper((string)(IPS_GetInstance($backend)['ModuleInfo']['ModuleID'] ?? '')) !== self::NATIVE_BACKEND) return null;
            } else {
                return null;
            }

            if (!function_exists('SECB_IsNativePortalAuthenticatedWithContext') || !function_exists('SECB_GetNativePortalLoginURL')
                || IPS_HasChanges($backend) || IPS_GetProperty($backend, 'Enabled') !== true) return null;
            $frontend = IPS_GetProperty($backend, 'FrontendInstanceID');
            $origin = $this->webOrigin((string)IPS_GetProperty($backend, 'AdminOrigin'));
            if ($origin === '' || !is_int($frontend) || $frontend <= 0 || !IPS_InstanceExists($frontend)
                || IPS_HasChanges($frontend)
                || strtoupper((string)(IPS_GetInstance($frontend)['ModuleInfo']['ModuleID'] ?? '')) !== self::NATIVE_FRONTEND
                || IPS_GetProperty($frontend, 'Enabled') !== true || IPS_GetProperty($frontend, 'BackendInstanceID') !== $backend
                || $this->webOrigin((string)IPS_GetProperty($frontend, 'AdminOrigin')) !== $origin) return null;
            return ['id'=>$id, 'backend'=>$backend];
        } catch (Throwable $e) {
            return null;
        }
    }

    public function SetupHook(): void
    {
        $this->SetTimerInterval('HookSetup', 0);
        if (IPS_GetKernelRunlevel() !== 10103) return;
        if (!IPS_SemaphoreEnter('ALPORT.WebhookControl', 1000)) {
            $this->SetTimerInterval('HookSetup', 1500);
            $this->debug('WebhookControl busy, retry scheduled.');
            return;
        }
        try {
            $ids = IPS_GetInstanceListByModuleID(self::WEBHOOK_CONTROL);
            if (count($ids) !== 1) {
                throw new RuntimeException('WebhookControl unavailable or pending changes.');
            }
            $id = (int)$ids[0];
            if (IPS_HasChanges($id)) {
                $this->SetTimerInterval('HookSetup', 1500);
                return; // Preserve pending registry edits.
            }
            $current = json_decode((string)IPS_GetProperty($id, 'Hooks'), true);
            if (!is_array($current) || array_values($current) !== $current) {
                throw new RuntimeException('Invalid webhook registry.');
            }
            $path = $this->webPath();
            $enabled = $this->ReadPropertyBoolean('WebEnabled');
            $next = [];
            $found = false;
            foreach ($current as $entry) {
                if (($entry['Hook'] ?? '') === $path) {
                    if ((int)($entry['TargetID'] ?? 0) !== $this->InstanceID) {
                        throw new RuntimeException('Webhook path already belongs to another object.');
                    }
                    if (!$enabled || $found) continue;
                    $found = true;
                }
                $next[] = $entry;
            }
            if ($enabled && !$found) $next[] = ['Hook' => $path, 'TargetID' => $this->InstanceID];
            if ($next !== $current) {
                IPS_SetProperty($id, 'Hooks', json_encode($next, JSON_THROW_ON_ERROR));
                IPS_ApplyChanges($id);
            }
            $this->SetValue('WebPath', $enabled ? $path : 'Web page disabled');
            $this->debug('LichtBlick page webhook ' . ($enabled ? 'enabled' : 'disabled') . ': ' . $path);
        } catch (Throwable $e) {
            $this->SetValue('WebPath', 'Webhook setup failed: ' . $e->getMessage());
            $this->SetTimerInterval('HookSetup', 0); // Explicit repair after configuration/ownership errors.
            $this->debug('Webhook setup failed: ' . $e->getMessage());
        } finally {
            IPS_SemaphoreLeave('ALPORT.WebhookControl');
        }
    }

    private function webOrigins(int $vault): array
    {
        $origins = [$this->webOrigin((string)IPS_GetProperty($vault, 'PortalOrigin'))];
        try { $origins[] = $this->webOrigin((string)IPS_GetProperty($vault, 'PortalBackupOrigin')); }
        catch (Throwable $e) { /* Older vaults have only one origin. */ }
        return array_values(array_filter(array_unique($origins)));
    }

    private function webPortalPath(array $vault): string
    {
        if ($vault['backend'] === 0) return AFSystemPortalNavigationV1::path($vault['id']);
        try {
            $controls = IPS_GetInstanceListByModuleID(self::WEBHOOK_CONTROL);
            if (count($controls) !== 1) return '';
            $hooks = json_decode((string)IPS_GetProperty((int)$controls[0], 'Hooks'), true, 64, JSON_THROW_ON_ERROR);
            if (!is_array($hooks) || !array_is_list($hooks)) return '';
            $matches = array_values(array_filter($hooks, static fn($hook) => is_array($hook) && ($hook['Hook'] ?? '') === '/hook/portal'));
            if (count($matches) !== 1) return '';

            $portal = (int)($matches[0]['TargetID'] ?? 0);
            if ($portal <= 0 || !IPS_InstanceExists($portal)
                || strtoupper((string)(IPS_GetInstance($portal)['ModuleInfo']['ModuleID'] ?? '')) !== self::SYSTEM_PORTAL
                || IPS_GetProperty($portal, 'Enabled') !== true) return '';
            $selected = (int)IPS_GetProperty($portal, 'VaultInstanceID');
            if ($selected === $vault['backend'] || $selected === $vault['id']) return '/hook/portal';
            if ($selected < 0 || $selected === 1) return '';
            $portalVault = $this->webSecretsConnection($selected);
            return ($portalVault['backend'] ?? 0) === $vault['backend'] ? '/hook/portal' : '';
        } catch (Throwable $e) {
            return '';
        }
    }

    /** A read-only snapshot: opening the dashboard never fetches, learns or commands heating. */
    private function webState(): array
    {
        $now = time();
        $values = [];
        foreach (['CurrentPriceCt','PriceValid','PriceStart','PriceEnd','LastSuccessfulFetch','PriceStatus','FetchStatus',
            'ThresholdCt','ReferenceThresholdCt','EffectiveThresholdCt','EntryThresholdCt','DecisionReason',
            'DailyCandidateCt','ThresholdCalculatedAt','DailyStatus','WeatherHeatPumpPowerPercent',
            'WeatherOutsideTemperatureC','WeatherCOP','WeatherSystemCOP','WeatherHeatPumpKW','WeatherModelValid',
            'WeatherModelStatus','PriceHistoryStatus'] as $key) $values[$key] = $this->GetValue($key);
        $values['PriceAvailable'] = $values['PriceStart'] > 0 && $values['PriceStart'] <= $now
            && $now < $values['PriceEnd'] && $values['LastSuccessfulFetch'] > 0
            && $now < $values['LastSuccessfulFetch'] + $this->ReadPropertyInteger('MaxCacheAgeHours') * 3600;
        $values['PriceValid'] = $values['PriceValid'] === true && $values['PriceAvailable'];
        $heating=$this->measuredHeatingView();$e=$heating['economics'];
        $enabled=$this->ReadPropertyBoolean('Enabled');$fresh=$enabled&&$values['PriceValid']&&$e!==null;
        $outside=$e['outside']??null;$outsideUpdated=$e['updatedAt']??null;
        $slots = json_decode((string)$this->GetValue('PriceSchedule'), true);
        if (!is_array($slots) || !array_is_list($slots) || count($slots) > 512) $slots = [];
        $slots = array_values(array_filter($slots, static fn($s)=>is_array($s) && is_int($s['start'] ?? null)
            && is_int($s['end'] ?? null) && $s['end'] > $now && is_numeric($s['price'] ?? null)));
        return ['instanceID'=>$this->InstanceID,'updatedAt'=>$now,'enabled'=>$enabled,
            'recommendation'=>['valid'=>$fresh,'source'=>$fresh?$e['source']:($enabled?2:0),
                'powerPercent'=>$fresh?$e['powerPercent']:0,'validUntil'=>$fresh?$e['validUntil']:0,'reason'=>$heating['reason']],
            'values'=>$values,'outside'=>['temperatureC'=>$outside,'updatedAt'=>$outsideUpdated],'heating'=>$heating,
            'settings'=>['postalCode'=>$this->ReadPropertyString('PostalCode'),'tariffVerified'=>$this->ReadPropertyBoolean('TariffVerified'),
                'historyStartDate'=>$this->ReadPropertyString('PriceHistoryStartDate'),
                'safetyMarginPercent'=>$this->ReadPropertyFloat('SafetyMarginPercent'),'hysteresisCt'=>$this->ReadPropertyFloat('HysteresisCt'),
                'gasPriceCt'=>$this->ReadPropertyFloat('GasPriceCt')]+$this->consumptionSettings()+$this->gasHistorySettings()+$this->waterSettings(),
            'curve'=>[],'slots'=>$slots,'debug'=>substr((string)$this->GetValue('DebugLog'),-32000)];
    }

    protected function ProcessHookData()
    {
        $result = $this->webResponse($_SERVER, $_GET);
        http_response_code($result['status']);
        foreach ($result['headers'] as $name=>$value) header($name.': '.$value);
        if (strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET')) !== 'HEAD') echo $result['body'];
    }

    private function webResponse(array $server, array $query): array
    {
        $headers = ['Content-Type'=>'application/json; charset=utf-8','Cache-Control'=>'private, no-store, max-age=0',
            'Pragma'=>'no-cache','X-Content-Type-Options'=>'nosniff','Referrer-Policy'=>'no-referrer','X-Frame-Options'=>'DENY',
            'Content-Security-Policy'=>"default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"];
        $reply = static fn(int $status,$data,array $extra=[])=>['status'=>$status,'headers'=>array_replace($headers,$extra),
            'body'=>is_string($data) ? $data : json_encode($data,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_INVALID_UTF8_SUBSTITUTE|JSON_THROW_ON_ERROR)];
        $method = strtoupper((string)($server['REQUEST_METHOD'] ?? 'GET'));
        if (!in_array($method,['GET','HEAD'],true)) return $reply(405,['error'=>'Read-only page; method not allowed.'],['Allow'=>'GET, HEAD']);
        if (!$this->ReadPropertyBoolean('WebEnabled')) return $reply(503,['error'=>'Verbrauch & Kosten web page disabled.']);
        try {
            $vault = $this->webSecretsConnection();
            if ($vault === null) return $reply(503,['error'=>'An enabled Secrets Manager HTTPS portal is required.']);
            $backend = $vault['backend'];
            $path = $this->webPath();
            $context = '';
            if ($backend > 0) {
                $allowed = ['HTTP_HOST','HTTP_COOKIE','REMOTE_ADDR','HTTPS','REQUEST_SCHEME',
                    'HTTP_X_FORWARDED_HOST','HTTP_X_FORWARDED_PROTO','HTTP_FORWARDED'];
                $context = json_encode(array_filter(array_intersect_key($server, array_flip($allowed)), 'is_string'), JSON_THROW_ON_ERROR);
                if (strlen($context) > 16384) return $reply(400,['error'=>'Browser request context is too large.']);
                // The native backend validates the origin and session together, including approved backup origins.
                $authenticated = SECB_IsNativePortalAuthenticatedWithContext($backend, $context);
            } else {
                $authenticated = SEC_IsPortalAuthenticated($vault['id']);
            }
            if ($authenticated !== true) {
                if ($method === 'GET' && !isset($query['view'])) {
                    $login = $backend > 0 ? SECB_GetNativePortalLoginURL($backend, $path, $context)
                        : '/hook/secrets_'.$vault['id'].'?portal=1&return='.rawurlencode($path);
                    return $reply(303,'',['Location'=>$login]);
                }
                return $reply(401,['error'=>'Passkey session expired. Sign in through the portal.']);
            }
            if ($backend === 0) {
                $origin = $this->webOrigin('https://'.($server['HTTP_HOST'] ?? ''));
                if ($origin === '' || !in_array($origin,$this->webOrigins($vault['id']),true)) return $reply(403,['error'=>'Use the configured SecretsManager HTTPS portal origin.']);
            }
            if (($query['view'] ?? '') === 'state') return $reply(200,$this->webState());
            if (($query['view'] ?? '') === 'electricity-price-comparison') {
                try {
                    if(!is_string($query['from']??null)||!is_string($query['to']??null)||!is_string($query['fixedCt']??'34')
                        ||!is_numeric($query['fixedCt']??'34'))throw new InvalidArgumentException('Select dates and a fixed price in ct/kWh');
                    return $reply(200,$this->electricityPriceComparison($query['from'],$query['to'],(float)($query['fixedCt']??34)));
                }catch(InvalidArgumentException $e){return $reply(400,['error'=>$e->getMessage()]);}
                catch(RuntimeException $e){return $reply(503,['error'=>$e->getMessage()]);}
            }
            if (($query['view'] ?? '') === 'price-history') {
                try {
                    if (!is_string($query['from'] ?? null) || !is_string($query['to'] ?? null)) throw new InvalidArgumentException('Select from/to dates');
                    return $reply(200, $this->historyChart($query['from'], $query['to']));
                } catch (InvalidArgumentException $e) { return $reply(400, ['error' => $e->getMessage()]); }
            }
            if (($query['view'] ?? '') === 'consumption-history') {
                try {
                    if (!is_string($query['from'] ?? null) || !is_string($query['to'] ?? null) || !is_string($query['resolution'] ?? 'auto')) throw new InvalidArgumentException('Select from/to dates and resolution');
                    return $reply(200, $this->consumptionChart($query['from'], $query['to'], $query['resolution'] ?? 'auto'));
                } catch (InvalidArgumentException $e) { return $reply(400, ['error'=>$e->getMessage()]); }
                catch (RuntimeException $e) { return $reply(503, ['error'=>$e->getMessage()]); }
            }
            if (($query['view'] ?? '') === 'gas-history') {
                try {
                    if (!is_string($query['from'] ?? null) || !is_string($query['to'] ?? null) || !is_string($query['resolution'] ?? 'auto')) throw new InvalidArgumentException('Select from/to dates and resolution');
                    return $reply(200, $this->gasHistoryChart($query['from'], $query['to'], $query['resolution'] ?? 'auto'));
                } catch (InvalidArgumentException $e) { return $reply(400, ['error'=>$e->getMessage()]); }
                catch (RuntimeException $e) { return $reply(503, ['error'=>$e->getMessage()]); }
            }
            if (in_array($query['view'] ?? '', ['water-history','total-consumption'],true)) {
                try {
                    if (!is_string($query['from'] ?? null) || !is_string($query['to'] ?? null) || !is_string($query['resolution'] ?? 'auto')) throw new InvalidArgumentException('Select from/to dates and resolution');
                    $data=$query['view']==='water-history' ? $this->waterHistoryChart($query['from'],$query['to'],$query['resolution']??'auto') : $this->totalHistoryChart($query['from'],$query['to'],$query['resolution']??'auto');
                    return $reply(200,$data);
                } catch (InvalidArgumentException $e) { return $reply(400,['error'=>$e->getMessage()]); }
                catch (RuntimeException $e) { return $reply(503,['error'=>$e->getMessage()]); }
            }
            if (isset($query['view'])) return $reply(404,['error'=>'Unknown view.']);
            $nonce = base64_encode(random_bytes(24));
            $escape = static fn($v)=>htmlspecialchars((string)$v,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');
            $template = file_get_contents(__DIR__.'/page.html');
            if ($template === false) throw new RuntimeException('Page template missing.');
            $login = $backend > 0 ? $path : '/hook/secrets_'.$vault['id'].'?portal=1&return='.rawurlencode($path);
            return $reply(200,strtr($template,['{{NONCE}}'=>$escape($nonce),'{{PATH}}'=>$escape($path),
                '{{INSTANCE}}'=>(string)$this->InstanceID,'{{PORTAL}}'=>$escape($this->webPortalPath($vault)),
                '{{LOGIN}}'=>$escape($login)]),[
                'Content-Type'=>'text/html; charset=utf-8',
                'Content-Security-Policy'=>"default-src 'none'; script-src 'nonce-$nonce'; style-src 'nonce-$nonce'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"]);
        } catch (Throwable $e) {
            $this->debug('WEB ERROR '.$e->getMessage());
            return $reply(503,['error'=>'Consumption page request failed. Check module configuration and debug log.']);
        }
    }
}


