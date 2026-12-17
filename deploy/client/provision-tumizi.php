<?php
// Execute only on Tumizi production, with its own application bootstrap.
require '/var/www/tumizi/vendor/autoload.php';
$app = require '/var/www/tumizi/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
if (config('app.url') !== 'https://app.tumizi.africa') throw new RuntimeException('Production host required');
$actor = App\Models\User::where('email','kariukia225@gmail.com')->firstOrFail();
if (App\Models\Organisation::where('slug','kenvision')->exists()) throw new RuntimeException('Already provisioned; inspect existing configuration before changing it');
$result = Illuminate\Support\Facades\DB::transaction(function () use ($actor) {
    $root = App\Models\User::findOrFail($actor->root_user_id ?: $actor->id);
    $org = App\Models\Organisation::create(['name'=>'Kenvision','slug'=>'kenvision','domain'=>'kenvisiontechniks.com','country'=>'Kenya','base_currency'=>'KES','is_active'=>true,'owner_id'=>$root->id,'root_user_id'=>$root->id]);
    foreach ([$root,$actor] as $user) $org->users()->syncWithoutDetaching([$user->id=>['role'=>$user->id===$root->id?'owner':'member','is_primary'=>false,'joined_at'=>now()]]);
    app(App\Services\OrganisationRoles::class)->provision($org,$root);
    app(App\Services\OrganisationRoles::class)->grant($actor,$org,'admin');
    app(App\Services\EntitlementService::class)->createLiveRow($org);
    app(App\Services\ModuleAssignmentService::class)->sync($org,[App\Models\Module::where('slug','expense-management')->firstOrFail()->id],$actor);
    $wallet = App\Models\Wallet::create(['organisation_id'=>$org->id,'name'=>'Kenvision Collections','account_number'=>'KENVISION','collection_alias'=>'KENVISION','currency'=>'KES','is_active'=>true,'is_demo'=>false,'is_default'=>true,'available_balance'=>0]);
    app(App\Services\WalletAccountPaymentService::class)->set($wallet,true,'Kenvision production collections approved by Andrew',$actor);
    app(App\Services\OrganisationRevenueSettings::class)->update($org,['payout_fee_enabled'=>true,'collection_fee_enabled'=>true,'collection_fee_percentage'=>1,'collection_fee_mode'=>'business','collection_fee_customer_percentage'=>0,'settlement_fee_enabled'=>false,'settlement_fee_percentage'=>0],$actor);
    $partner = App\Models\IntegrationPartner::create(['name'=>'Kenvision Platform','slug'=>'kenvision-platform','status'=>'active','environment'=>'production','organisation_id'=>$org->id,'developer_organisation_id'=>$org->id,'wallet_id'=>$wallet->id,'metadata'=>['environment'=>'production','registered_by'=>$actor->id,'description'=>'Kenvision course and training collections']]);
    [$key,$plain] = App\Models\IntegrationPartnerApiKey::issue($partner,'Kenvision production collections',['partner_payments:create','partner_payments:read','partner_wallet:read']);
    $secret = 'tiwhsec_'.bin2hex(random_bytes(32));
    App\Models\IntegrationPartnerWebhookEndpoint::create(['integration_partner_id'=>$partner->id,'name'=>'Kenvision CMS collections','callback_url'=>'https://cms.kenvisiontechniks.com/api/tumizi/webhook','signing_secret'=>$secret,'subscribed_events'=>['partner.customer_payment.updated'],'status'=>'active']);
    $policies=app(App\Services\PlatformPaymentPolicyService::class);$values=$policies->current();
    foreach (['partner_paybill_app_ids','partner_wallet_alias_stk_app_ids'] as $field) $values[$field]=array_values(array_unique([...($values[$field]??[]),$partner->id]));
    $policies->update($values,$actor,null,'Enable Kenvision STK and Paybill collections');
    $path='/root/kenvision-tumizi-production.env';
    $env="TUMIZI_API_URL=https://api.tumizi.africa/api/partner/v1\nTUMIZI_API_KEY=$plain\nTUMIZI_WEBHOOK_SECRET=$secret\nTUMIZI_WALLET_ID=$wallet->id\nTUMIZI_APP_ID=$partner->id\n";
    file_put_contents($path,$env);chmod($path,0600);
    return ['organisation_id'=>$org->id,'app_id'=>$partner->id,'wallet_id'=>$wallet->id,'wallet_account'=>$wallet->account_number,'paybill'=>(string)config('mpesa.shortcode'),'modules'=>$org->fresh()->accessibleModuleSlugs(),'payout_default_tariffs'=>app(App\Services\PayoutFeeService::class)->usesDefaults($org),'collection_fee_percentage'=>1,'fee_paid_by'=>'business','key_scopes'=>$key->scopes,'wallet_balance'=>0,'credentials'=>'written to root-only file; values withheld'];
});
echo json_encode($result,JSON_PRETTY_PRINT).PHP_EOL;
