BEGIN TRY

BEGIN TRAN;

-- CreateTable
CREATE TABLE [dbo].[WorkFlowUser] (
    [id] INT NOT NULL IDENTITY(1,1),
    [userID] NVARCHAR(1000) NOT NULL,
    [name_req] NVARCHAR(1000),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [WorkFlowUser_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [WorkFlowUser_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [WorkFlowUser_userID_key] UNIQUE NONCLUSTERED ([userID])
);

-- CreateTable
CREATE TABLE [dbo].[WorkFlowDetail] (
    [id] INT NOT NULL IDENTITY(1,1),
    [role] NVARCHAR(1000) NOT NULL,
    [name] NVARCHAR(1000) NOT NULL,
    [position] NVARCHAR(1000),
    [form] NVARCHAR(1000),
    [userID] NVARCHAR(1000) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [WorkFlowDetail_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [WorkFlowDetail_pkey] PRIMARY KEY CLUSTERED ([id])
);


CREATE UNIQUE INDEX IX_Memo_memoNo_notnull
ON [dbo].[Memo] (memoNo)
WHERE memoNo IS NOT NULL;


-- AddForeignKey
ALTER TABLE [dbo].[WorkFlowDetail] ADD CONSTRAINT [WorkFlowDetail_userID_fkey] FOREIGN KEY ([userID]) REFERENCES [dbo].[WorkFlowUser]([userID]) ON DELETE CASCADE ON UPDATE CASCADE;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
