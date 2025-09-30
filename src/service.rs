#![cfg_attr(target_arch = "wasm32", no_main)]

use std::sync::Arc;

use async_graphql::{Context, EmptySubscription, Object, Request, Response, Schema};
use linera_sdk::{
    linera_base_types::{AccountOwner, ChainId, WithServiceAbi},
    service,
    views::View,
    Service,
    ServiceRuntime,
};

mod query;

use passport_nft::{
    AddAchievementArgs, AddNetworkArgs, IncreaseScoreArgs, MintArgs, PassportNftAbi,
    PassportOperation, PassportState, TokenId, TransferArgs,
};

pub struct PassportService {
    state: Arc<PassportState>,
    runtime: Arc<ServiceRuntime<Self>>,
}

service!(PassportService);

impl WithServiceAbi for PassportService {
    type Abi = PassportNftAbi;
}

impl Service for PassportService {
    type Parameters = ();

    async fn new(runtime: ServiceRuntime<Self>) -> Self {
        let state = PassportState::load(runtime.root_view_storage_context())
            .await
            .expect("Failed to load state");
        PassportService {
            state: Arc::new(state),
            runtime: Arc::new(runtime),
        }
    }

    async fn handle_query(&self, request: Request) -> Response {
        let schema = Schema::build(
            query::QueryRoot {
                state: self.state.clone(),
            },
            MutationRoot,
            EmptySubscription,
        )
        .data(self.runtime.clone())
        .finish();
        schema.execute(request).await
    }
}

struct MutationRoot;

#[Object]
impl MutationRoot {
    async fn mint(
        &self,
        ctx: &Context<'_>,
        token_id: TokenId,
        owner: AccountOwner,
        prompt: String,
        story: String,
    ) -> [u8; 0] {
        let runtime = ctx.data::<Arc<ServiceRuntime<PassportService>>>().unwrap();
        let operation = PassportOperation::Mint(MintArgs {
            token_id,
            owner,
            prompt,
            story,
        });
        runtime.schedule_operation(&operation);
        []
    }

    async fn transfer(
        &self,
        ctx: &Context<'_>,
        token_id: TokenId,
        new_owner: AccountOwner,
    ) -> [u8; 0] {
        let runtime = ctx.data::<Arc<ServiceRuntime<PassportService>>>().unwrap();
        let operation = PassportOperation::Transfer(TransferArgs {
            token_id,
            new_owner,
        });
        runtime.schedule_operation(&operation);
        []
    }

    async fn add_achievement(
        &self,
        ctx: &Context<'_>,
        token_id: TokenId,
        achievement: String,
    ) -> [u8; 0] {
        let runtime = ctx.data::<Arc<ServiceRuntime<PassportService>>>().unwrap();
        let operation = PassportOperation::AddAchievement(AddAchievementArgs { token_id, achievement });
        runtime.schedule_operation(&operation);
        []
    }

    async fn add_network(
        &self,
        ctx: &Context<'_>,
        token_id: TokenId,
        chain_id: ChainId,
    ) -> [u8; 0] {
        let runtime = ctx.data::<Arc<ServiceRuntime<PassportService>>>().unwrap();
        let operation = PassportOperation::AddNetwork(AddNetworkArgs { token_id, chain_id });
        runtime.schedule_operation(&operation);
        []
    }

    async fn increase_score(
        &self,
        ctx: &Context<'_>,
        token_id: TokenId,
        amount: u64,
    ) -> [u8; 0] {
        let runtime = ctx.data::<Arc<ServiceRuntime<PassportService>>>().unwrap();
        let operation = PassportOperation::IncreaseScore(IncreaseScoreArgs { token_id, amount });
        runtime.schedule_operation(&operation);
        []
    }
}
