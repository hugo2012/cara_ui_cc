sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"../modules/Base",
	"../modules/DataTracking",
	"sap/ui/model/json/JSONModel",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/m/MessageBox",
	"sap/ui/core/Fragment",
	"sap/ui/export/Spreadsheet",
	"../../service/Service"
], function (Controller, Base, DataTracking, JSONModel, Filter, FilterOperator, MessageBox, Fragment, Spreadsheet, Service) {
	"use strict";
	
	

	return {

		itemRenderer: function (sId, oContext) {
			let sPath = oContext.getPath();
			let oData = oContext.getObject();
			if (!oData.isEditable) {
				return new sap.m.ColumnListItem({
					// highlight: "{= ${dataModel>" + sPath + "/Deactivated} === 'X' ?  'Error' : 'Success' }",
					cells: [
						new sap.m.HBox({
							alignItems: "Center",
							items: [
								new sap.m.ObjectStatus({
									// text: `{dataModel>${sPath}/Status}`,
									state: {
										parts: [
											`dataModel>${sPath}/Status`,
											`dataModel>${sPath}/Deactivated`
										],
										formatter: this.questionTable.idStatusFormatter
									},
									icon: {
										parts: [
											`dataModel>${sPath}/Status`,
											`dataModel>${sPath}/Deactivated`
										],

										formatter: this.questionTable.idStatusIconFormatter
									},
									inverted: true,
									tooltip: {
										parts: [
											`dataModel>${sPath}/Status`,
											`dataModel>${sPath}/Deactivated`
										],

										formatter: this.questionTable.idStatusTooltipFormatter
									},
									layoutData: new sap.m.FlexItemData({
										minWidth: "0.75rem"
									})
								}),
								new sap.m.ObjectIdentifier({
									title: `{dataModel>${sPath}/Quescounter}`
								}).addStyleClass("sapUiTinyMarginBegin")
							]
						}),
						new sap.m.VBox({
							items: [
								new sap.m.Text({
									text: `{dataModel>${sPath}/Question}`
								}),
								new sap.m.HBox({
									items: [

										new sap.m.ObjectStatus({
											text: "{dataModel>Workstream}",
											state: "Information",
											layoutData: new sap.m.FlexItemData({
												baseSize: "33%"
											})
										}).addStyleClass("sapUiTinyMarginTopBottom"),

										new sap.m.ObjectStatus({
											text: "{dataModel>Category}",
											state: "Information",
											layoutData: new sap.m.FlexItemData({
												baseSize: "33%"
											})
										}).addStyleClass("sapUiTinyMarginTopBottom"),


										new sap.m.ObjectStatus({
											text: "{dataModel>Subteam}",
											state: "Information",
											layoutData: new sap.m.FlexItemData({
												baseSize: "33%"
											})
										}).addStyleClass("sapUiTinyMarginTopBottom"), 
										
										new sap.ui.core.Icon({
											src: "sap-icon://attachment",
											color: "#006400", 
											visible: "{= ${dataModel>Attachment} === 'X' ? true : false}", 
											press: this.questionAttachment.onViewAttachmentBtnPress.bind(this)
										}).addStyleClass("sapUiSmallMarginEnd")
									]
								})
							]
						})
					]
				})
			} else {
				return new sap.m.ColumnListItem({
					cells: [
						new sap.m.HBox({
							alignItems: "Center",
							items: [
								new sap.m.ObjectStatus({
									// text: `{dataModel>${sPath}/Status}`,
									state: {
										parts: [
											`dataModel>${sPath}/Status`,
											`dataModel>${sPath}/Deactivated`
										],
										formatter: this.questionTable.idStatusFormatter
									},
									icon: {
										parts: [
											`dataModel>${sPath}/Status`,
											`dataModel>${sPath}/Deactivated`
										],

										formatter: this.questionTable.idStatusIconFormatter
									},
									inverted: true,
									tooltip: {
										parts: [
											`dataModel>${sPath}/Status`,
											`dataModel>${sPath}/Deactivated`
										],

										formatter: this.questionTable.idStatusTooltipFormatter
									},
									layoutData: new sap.m.FlexItemData({
										minWidth: "0.75rem"
									})
								}),
								new sap.m.ObjectIdentifier({
									title: `{dataModel>${sPath}/Quescounter}`
								}).addStyleClass("sapUiTinyMarginBegin"),
							]
						}),
						new sap.m.VBox({
							items: [
								new sap.m.TextArea({
									rows: 5,
									width: "93%",
									value: `{dataModel>Question}`
								}),
								new sap.m.HBox({
									items: [
										new sap.m.ComboBox({
											valueState: `{dataModel>workstreamCbState}`,
											valueStateText: `{dataModel>workstreamCbStateText}`,
											selectedKey: `{dataModel>Workstream}`,
											items: {
												path: "dataModel>/workstreamList",
												template: new sap.ui.core.Item({
													key: "{dataModel>Workstream}",
													text: "{dataModel>Workstream}"
												})
											},
											layoutData: new sap.m.FlexItemData({
												baseSize: "33%"
											})
										}).addStyleClass("sapUiTinyMarginBegin"),

										new sap.m.ComboBox({
											valueState: `{dataModel>categoryCbState}`,
											valueStateText: `{dataModel>categoryCbStateText}`,
											selectedKey: `{dataModel>Category}`,
											items: {
												path: "dataModel>/categoryList",
												template: new sap.ui.core.Item({
													key: "{dataModel>Category}",
													text: "{dataModel>Category}"
												})
											},
											layoutData: new sap.m.FlexItemData({
												baseSize: "33%"
											})
										}).addStyleClass("sapUiTinyMarginBegin"),

										new sap.m.ComboBox({
											valueState: `{dataModel>subteamCbState}`,
											valueStateText: `{dataModel>subteamCbStateText}`,
											selectedKey: `{dataModel>Subteam}`,
											items: {
												path: "dataModel>/subteamList",
												template: new sap.ui.core.Item({
													key: "{dataModel>Subprocess}",
													text: "{dataModel>Subprocess}"
												})
											},
											enabled: "{= ${dataModel>/subteamList/length} > 0}",
											layoutData: new sap.m.FlexItemData({
												baseSize: "33%"
											})
										}).addStyleClass("sapUiTinyMarginBegin"),
										
										new sap.ui.core.Icon({
											src: "sap-icon://upload",
											color: "#006400", 
											press: this.questionAttachment.handleQuesTblAttchUploadBtnPress.bind(this)
										}).addStyleClass("sapUiSmallMarginEnd")
									]
								})
							]
						}),

					]
				})
			}

		},
		// End of methods added by Nivedita
		fillQuestionTable: function () {
			let oSelectedProcess = this.getModel("selectionModel").getProperty("/selectedProcess");
			let sSubscenarioId = "";
			let sL3id = "";
			let sSolmanid = "";
			let {
				selectedProgram,
				selectedProcessTable
			} = this.getView().getModel("selectionModel").getData();

			if (oSelectedProcess.LevelId === "L2") {
				sSubscenarioId = oSelectedProcess.ProcessId;
			} else if (oSelectedProcess.LevelId === "L3") {
				sL3id = oSelectedProcess.ProcessId;
			} else if (oSelectedProcess.LevelId === "L3V") {
				sSolmanid = oSelectedProcess.ProcessId;
			}

			return this.getService().getAllQuestion(selectedProgram, selectedProcessTable, sL3id, sSolmanid, sSubscenarioId).then(
				function (aData) {
					this.getView().getModel("dataModel").setProperty("/selectedProcessQuestionData", aData);
					this.getQuestionTable().bindItems({
						path: 'dataModel>/selectedProcessQuestionData',
						factory: this.questionTable.itemRenderer.bind(this)
					})

					if (this.getModel("displayModel").getProperty("/enableHideDeactivated")) {
						this.getQuestionTable().getBinding("items").filter([
							new sap.ui.model.Filter("Deactivated", sap.ui.model.FilterOperator.NE, "X")
						])
					} else {
						this.getQuestionTable().getBinding("items").filter([])
					}

					this.dataTracking.setBeforeChangePoint(this);
					this.questionTable.enableDefaultMode.call(this);
					return aData;
				}.bind(this));
		},
		clearQuestionTable: function () {
			let sPath = this.getQuestionTable().getBinding("items").getPath();
			let oModel = this.getQuestionTable().getBinding("items").getModel();
			oModel.setProperty(sPath, []);
			this.questionTable.enableDefaultMode.call(this);
		},
		enableDefaultMode: function () {
			let oModel = this.getModel("displayModel");
			oModel.setProperty("/enableUploadBtn", true);
			oModel.setProperty("/enableActiveBtn", true);
			oModel.setProperty("/enableReleaseBtn", true);
			oModel.setProperty("/enableAddBtn", true);
			oModel.setProperty("/enableEditBtn", true);
			oModel.setProperty("/enableSaveBtn", false);
			oModel.setProperty("/enableCancelBtn", false);
			oModel.setProperty("/hasSelectedQuestion", false);
			oModel.setProperty("/questionTableMode", "default");
			this.getQuestionTable().setMode(sap.m.ListMode.SingleSelectLeft);
		},
		enableAddMode: function (sModeName) { // Add or Edit
			let oModel = this.getModel("displayModel");
			oModel.setProperty("/enableUploadBtn", false);
			oModel.setProperty("/enableActiveBtn", false);
			oModel.setProperty("/enableReleaseBtn", false);
			oModel.setProperty("/enableAddBtn", false);
			oModel.setProperty("/enableEditBtn", false);
			oModel.setProperty("/hasSelectedQuestion", false);
			oModel.setProperty("/enableSaveBtn", true);
			oModel.setProperty("/enableCancelBtn", true);
			oModel.setProperty("/questionTableMode", sModeName);
			this.getQuestionTable().setMode(sap.m.ListMode.None);
		},

		onFreeTextSearch: function (oEvent) {
			var aSearchFilter = [];
			var aProperty = ["Quescounter", "Question", "Subteam", "Workstream"];
			aProperty.forEach(function (sProperty) {
				aSearchFilter.push(new Filter({
					path: sProperty,
					operator: FilterOperator.Contains,
					value1: oEvent.getParameter("value")
				}));

			}, this);

			var oSearchFilter = new Filter({
				filters: aSearchFilter,
				and: false // Use OR
			});

			this.getQuestionTable().getBinding("items").filter([oSearchFilter]);

		},

		onTableSelectionChange: function (oEvent) {
			let oItem = oEvent.getSource().getSelectedItem();
			this.getModel("displayModel").setProperty("/hasSelectedQuestion", oItem != null);
			if (oItem) {
				this.getModel("selectionModel").setProperty("/selectedQuestion", oItem.getBindingContext("dataModel").getObject());
			} else {
				this.getModel("selectionModel").setProperty("/selectedQuestion", null);
			}
		},

		onShowHideDeactivated: function (oEvent) {
			let bState = oEvent.getParameter("state");
			if (bState) {
				this.getQuestionTable().getBinding("items").filter([
					new sap.ui.model.Filter("Deactivated", sap.ui.model.FilterOperator.NE, "X")
				])
			} else {
				this.getQuestionTable().getBinding("items").filter([])
			}
		},

		onDeactivateBtnPress: function (oEvent) {
			let that = this;
			MessageBox.information("Do you want to Deactivate this question?", {
				actions: ["Sure", MessageBox.Action.CLOSE],
				emphasizedAction: "Sure",
				onClose: function (sAction) {
					if (sAction === "Sure") {
						let oData = that.getQuestionTable().getSelectedItem().getBindingContext("dataModel").getObject();
						oData.Deactivated = "X";

						var processLevel = that.getModel("selectionModel").getProperty("/selectedProcess").LevelId,
							occId = that.getModel("selectionModel").getProperty("/selectedProcess").OccId;
						if (processLevel === "L2") {
							oData.L2OccId = occId;
						}
						else if (processLevel === "L3") {
							oData.L3OccId = occId;
						}
						else if (processLevel === "L3V") {
							oData.L3vOccId = occId;
						}

						that.getService().createQuestion(oData).then(function (res) {
							MessageBox.success("Question deactivated successfully");
						},
							(err) => {
								MessageBox.error("Question deactivation failed");
							}).finally(() => {
								// Trigger render again
								that.questionTable.fillQuestionTable.call(that);
							});
					}
				}.bind(that),
				dependentOn: this.getView()
			});
		},
		onReleaseBtnPress: function (oEvent) {
			let that = this;
			MessageBox.information("Do you want to release the question?", {
				actions: ["Sure", MessageBox.Action.CLOSE],
				emphasizedAction: "Sure",
				onClose: function (sAction) {
					if (sAction === "Sure") {
						let oData = that.getQuestionTable().getSelectedItem().getBindingContext("dataModel").getObject();
						oData.Status = "Released";

						var processLevel = that.getModel("selectionModel").getProperty("/selectedProcess").LevelId,
							occId = that.getModel("selectionModel").getProperty("/selectedProcess").OccId;
						if (processLevel === "L2") {
							oData.L2OccId = occId;
						}
						else if (processLevel === "L3") {
							oData.L3OccId = occId;
						}
						else if (processLevel === "L3V") {
							oData.L3vOccId = occId;
						}

						that.getService().createQuestion(oData).then(function (res) {
							MessageBox.success("Question released successfully");
						},
							(err) => {
								MessageBox.error("Question released failed");
							}).finally(() => {
								// Trigger render again
								that.questionTable.fillQuestionTable.call(that);
							});
					}
				}.bind(this),
				dependentOn: this.getView()
			});
		},
		onAddBtnPress: function (oEvent) {
			if (this.getModel("selectionModel").getProperty("/selectedProcess")) {
				let aQuestionData = this.getView().getModel("dataModel").getProperty("/selectedProcessQuestionData");
				aQuestionData.unshift({
					...this.questionTable.createSingleEmptyQuesPayload.call(this),
					isEditable: true
				});
				this.getView().getModel("dataModel").setProperty("/selectedProcessQuestionData", aQuestionData);
				this.questionTable.enableAddMode.call(this, "add");
				this.byId("questionTableScroller").scrollTo(0);
			} else {
				MessageBox.warning("Please select the L3/ L3V process to create additional line for question");
			}
		},
		onEditBtnPress: function (oEvent) {
			let oData = this.getQuestionTable().getSelectedItem().getBindingContext("dataModel").getObject();
			let sContextPath = this.getQuestionTable().getSelectedItem().getBindingContext("dataModel").getPath()
			let { model, path } = this.getQuestionTable().getBindingInfo("items");

			let aData = this.getModel(model).getProperty(path);
			let aDraftQuestionList = [...aData] // Not deep clone
			let oEditingQuestion = Object.assign({}, oData)
			oEditingQuestion.isEditable = true;

			this.getModel(model).setProperty("/tmpSelectedProcessQuestionData", aDraftQuestionList);
			this.getModel(model).setProperty(sContextPath.replace(path, "/tmpSelectedProcessQuestionData"), oEditingQuestion);

			this.getQuestionTable().bindItems({
				path: 'dataModel>/tmpSelectedProcessQuestionData',
				factory: this.questionTable.itemRenderer.bind(this)
			})

			// oData.isEditable = true;

			// // Trigger render again
			// this.getQuestionTable().getBinding("items").refresh(true);
			this.questionTable.enableAddMode.call(this, "edit");
		},
		onSaveBtnPress: function (oEvent) {
			let that = this;
			let { model, path } = this.getQuestionTable().getBindingInfo("items");
			let aQuestionData = this.getModel(model).getProperty(path)
			let iIndex = aQuestionData.findIndex((oQuestion) => {
				return oQuestion.isEditable;
			});

			if (iIndex === -1) {
				return;
			}


			let sProcessTable = this.getModel("selectionModel").getProperty("/selectedProcessTable");
			if (sProcessTable === "I2P_Invest to Produce") {

				let aErrorField = this.questionTable.checkFieldIsValid.call(this, aQuestionData[iIndex]);
				if (aErrorField.includes("Workstream")) {
					aQuestionData[iIndex].workstreamCbState = sap.ui.core.ValueState.Error;
					aQuestionData[iIndex].workstreamCbStateText = "Workstream is required";
				}

				if (aErrorField.includes("Subteam")) {
					aQuestionData[iIndex].subteamCbState = sap.ui.core.ValueState.Error;
					aQuestionData[iIndex].subteamCbStateText = "Subteam is required for I2P";

				}

				if (aErrorField.includes("Category")) {
					aQuestionData[iIndex].categoryCbState = sap.ui.core.ValueState.Error;
					aQuestionData[iIndex].categoryCbStateText = "Category is required";
				}


				if (aErrorField.length > 0) {
					this.getQuestionTable().getBinding("items").refresh(true);
					return;
				}
			} else {
				let aErrorField = this.questionTable.checkFieldIsValid.call(this, aQuestionData[iIndex]);
				if (aErrorField.includes("Workstream")) {
					aQuestionData[iIndex].workstreamCbState = sap.ui.core.ValueState.Error;
					aQuestionData[iIndex].workstreamCbStateText = "Workstream is required";
				}

				if (aErrorField.includes("Category")) {
					aQuestionData[iIndex].categoryCbState = sap.ui.core.ValueState.Error;
					aQuestionData[iIndex].categoryCbStateText = "Category is required";
				}


				if (aErrorField.length > 0) {
					this.getQuestionTable().getBinding("items").refresh(true);
					return;
				}
			}

			let oPayload = this.questionTable.tableRowData2Payload.call(this, aQuestionData[iIndex]);

			if (this.getModel("displayModel").getProperty("/questionTableMode") === "add") {
				this.getService().createQuestion(oPayload)
				.then(function (oCreatedQuestion) {
					// Attachment Handling
					// Update Version, Questioncounter
					that.questionAttachment.updateDraftAttachmentWithQuestionInfo.call(that, oCreatedQuestion);
					// Save attachment
					return that.questionAttachment.saveAttachment.call(that);
				})
				.then(()=>{
					MessageBox.success("Question added successfully");
				})
				.catch((oError) => {
					// Catch any error from question or attachment
					MessageBox.error("Question add failed");
				})
				.finally(()=>{
					that.questionTable.fillQuestionTable.call(that);
					that.questionAttachment.discardDraft();
				})
			} else {
				this.getService().createQuestion(oPayload)
				.then((res)=> {
					MessageBox.success("Question is updated successfully. New version is created and displayed");
					// Save attachment, no need to update question info first in edit mode
					return that.questionAttachment.saveAttachment.call(that);
				}).catch((oError) => {
					// Catch any error from question or attachment
					MessageBox.error("Question add failed");
				})
				.finally(()=>{
					that.questionTable.fillQuestionTable.call(that);
					that.questionAttachment.discardDraft();
				})
			}
		},

		onCancelBtnPress: function (oEvent) {
			MessageBox.information("Do you really want to cancel the question maintenance ?", {
				actions: ["Sure", MessageBox.Action.CLOSE],
				emphasizedAction: "Sure",
				onClose: function (sAction) {
					if (sAction === "Sure") {

						let aQuestionData = this.getView().getModel("dataModel").getProperty("/selectedProcessQuestionData");
						aQuestionData.forEach((oQuestion) => {
							delete oQuestion.isEditable;
							delete oQuestion.workstreamCbState;
							delete oQuestion.workstreamCbStateText;
							delete oQuestion.subteamCbState;
							delete oQuestion.subteamCbStateText;

						});

						if (this.getModel("displayModel").getProperty("/questionTableMode") === "add") {
							aQuestionData.shift();
							this.getModel("dataModel").setProperty("/selectedProcessQuestionData", aQuestionData);
						} else {
							this.getModel("dataModel").setProperty("/selectedProcessQuestionData", aQuestionData);
							this.getQuestionTable().bindItems({
								path: 'dataModel>/selectedProcessQuestionData',
								factory: this.questionTable.itemRenderer.bind(this)
							})
						}

						this.questionTable.enableDefaultMode.call(this);
					}
				}.bind(this),
				dependentOn: this.getView()
			});

		},
		onCopyBtnPress: function (oEvent) {
			let oData = this.getQuestionTable().getSelectedItem().getBindingContext("dataModel").getObject();
			this.getModel("selectionModel").setProperty("/copiedQuestions", [oData]);
			this.getModel("displayModel").setProperty("/enableCopyBtn", false);
			this.getModel("displayModel").setProperty("/enablePasteBtn", true);
		},
		onPasteBtnPress: function (oEvent) {
			let that = this;
			MessageBox.information("Do you want to paste the copied question to this process ?", {
				actions: ["Sure", MessageBox.Action.CLOSE],
				emphasizedAction: "Sure",
				onClose: function (sAction) {
					if (sAction === "Sure") {
						let aCopiedQuestion = that.getModel("selectionModel").getProperty("/copiedQuestions");
						let aCreatePromise = aCopiedQuestion.map((oQuestion) => {
							let oPayload = that.questionTable.createSingleEmptyQuesPayload.call(this);

							var processLevel = that.getModel("selectionModel").getProperty("/selectedProcess").LevelId,
								occId = that.getModel("selectionModel").getProperty("/selectedProcess").OccId;
							if (processLevel === "L2") {
								oPayload = Object.assign(oPayload, {
									Workstream: oQuestion.Workstream,
									Subteam: oQuestion.Subteam,
									Question: oQuestion.Question,
									Category: oQuestion.Category,
									L2OccId: occId
								})
							}
							else if (processLevel === "L3") {
								oPayload = Object.assign(oPayload, {
									Workstream: oQuestion.Workstream,
									Subteam: oQuestion.Subteam,
									Question: oQuestion.Question,
									Category: oQuestion.Category,
									L3OccId: occId
								})
							}
							else if (processLevel === "L3V") {
								oPayload = Object.assign(oPayload, {
									Workstream: oQuestion.Workstream,
									Subteam: oQuestion.Subteam,
									Question: oQuestion.Question,
									Category: oQuestion.Category,
									L3vOccId: occId
								})
							}

							return that.getService().createQuestion(oPayload);
						});

						Promise.all(aCreatePromise).then(() => {
							MessageBox.success("Question is created!");
						}, () => {
							MessageBox.error("Error when trying create new question!");
						}).finally(() => {
							that.questionTable.fillQuestionTable.call(this);
							that.questionTable._clearCopiedQuestions.call(this);
						})

					}
				}.bind(this),
				dependentOn: this.getView()
			});
		},
		onUploadBtnPress: function (oEvent) {
			let that = this;
			var oJsonModel = new sap.ui.model.json.JSONModel();
			this.getView().setModel(oJsonModel, "excelUploadModel");
			var oView = that.getView();
			// create dialog lazily
			if (!that.byId("uploadDialogSet")) {
				// load asynchronous XML fragment
				Fragment.load({
					id: oView.getId(),
					name: "com.bosch.rbf0.cara.configcatalogue.view.fragment.ExcelUpload",
					controller: {
						onDownloadTemplate: this.questionTable.onDownloadTemplate.bind(this),
						onFileTypeMismatch: this.questionTable.onFileTypeMismatch.bind(this),
						onExcelPreviewBtnPress: this.questionTable.onExcelPreviewBtnPress.bind(this),
						onCloseDialogBtnPress: this.questionTable.onCloseDialogBtnPress.bind(this)
					}
				}).then(function (oDialog) {
					oView.addDependent(oDialog);
					oDialog.open();
					that.byId("idLinkDownloadTemplate").setVisible(true);
				});
			} else {
				that.byId("uploadDialogSet").open();
				that.byId("idLinkDownloadTemplate").setVisible(true);
			}
		},

		onDownloadTemplate: function (oEvent) {
			let oSettings = {
				workbook: {
					columns: this.questionTable.getUploadRequiredDataField.call(this).map((columnName) => {
						return {
							label: columnName,
							property: [columnName]
						}
					})
				},
				dataSource: [{}],
				fileName: "Question_Upload_Template_" + new Date(),
				worker: false
			};

			let oSheet = new Spreadsheet(oSettings);
			oSheet.build().finally(function () {
				oSheet.destroy();
			});
		},

		onFileTypeMismatch: function (oEvent) {
			MessageBox.error("Please select valid file format.");
		},

		// File Uploader
		onCloseDialogBtnPress: function (oEvt) {
			this.byId("uploadDialogSet").destroy();

		},
		onExcelPreviewBtnPress: function (oEvent) {
			let that = this;
			that.questionTable.promiseUploadExcelData.call(that).then((aData) => {
				// Validate format
				let aRequiredDataField = this.questionTable.getUploadRequiredDataField.call(this);
				let oInvalidData = aData.find((oData) => {
					for (let sField of aRequiredDataField) {
						if (!oData.hasOwnProperty(sField)) {
							return true;
						}
					}
					return false;
				});

				if (oInvalidData) {
					MessageBox.error("Please select valid file format.", {
						details: "File should have these columns names: " + aRequiredDataField.join(", ")
					});
					return;
				}

				oInvalidData = aData.find((oData) => {
					for (let sField of aRequiredDataField) {
						if (!oData.hasOwnProperty(sField)) {
							return true;
						}
					}
					return false;
				});

				let aInvalidField = [];
				oInvalidData = aData.find((oData) => {
					aInvalidField = this.questionTable.checkFieldIsValid.call(this, oData);
					return aInvalidField.length > 0;
				});

				if (oInvalidData && aInvalidField.length > 0) {
					MessageBox.error("Invalid excel data", {
						details: "The column should not be empty: " + aInvalidField.join(", ")
					});
					return;
				}


				let mProcesMap = this.getModel("dataModel").getProperty("/processesMap");
				let aCreatePromise = aData.map((oData) => {
					let oPayload = that.questionTable.createSingleEmptyQuesPayload.call(this);
					// For excel file should try to trace back occ_id from l2, l3, l3v
					oPayload = Object.assign(oPayload, {
						Workstream: oData.Workstream,
						Subteam: oData.Subteam,
						Question: oData.Question,
						Solmanid: oData.L3V,
						L3id: oData.L3,
						SubscenarioId: oData.L2,
						Category: oData.Category,
						L2OccId: mProcesMap[oData.L2]?.OccId,
						L3OccId: mProcesMap[oData.L3]?.OccId,
						L3vOccId: mProcesMap[oData.L3V]?.OccId
					})


					return that.getService().createQuestion(oPayload);
				});

				Promise.all(aCreatePromise)
				.then(() => {
					MessageBox.success("Questions Uploaded Successfully");
				})
				.catch((oError) => {
					MessageBox.error("File upload failed");
				})
				.finally(() => {
					that.questionTable.fillQuestionTable.call(this);
				})
		
			});
		},

		tableRowData2Payload: function (oRowData){
			let oPayload = Object.assign({}, oRowData);

			delete oPayload.isEditable;
			delete oPayload.workstreamCbState;
			delete oPayload.workstreamCbStateText;
			delete oPayload.subteamCbState;
			delete oPayload.subteamCbStateText;
			delete oPayload.categoryCbState;
			delete oPayload.categoryCbStateText;

			var processLevel = this.getModel("selectionModel").getProperty("/selectedProcess").LevelId,
				occId = this.getModel("selectionModel").getProperty("/selectedProcess").OccId;
			if (processLevel === "L2") {
				oPayload.L2OccId = occId;
			}
			else if (processLevel === "L3") {
				oPayload.L3OccId = occId;
			}
			else if (processLevel === "L3V") {
				oPayload.L3vOccId = occId;
			}

			return oPayload;
		},

		promiseUploadExcelData: function () {
			let that = this;
			return new Promise((resolve, reject) => {
				var oFileUploader = that.byId("idFileUploader");
				var domRef = oFileUploader.getFocusDomRef();
				var file = oFileUploader._aXhr[0].file;
				var excelData = {};

				if (file && window.FileReader) {
					var reader = new FileReader();
					reader.onload = function (e) {

						var data = e.target.result;

						var workbook = XLSX.read(data, {
							type: 'binary'
						});

						var base64old = btoa(workbook);
						workbook.SheetNames.forEach(function (sheetName) {
							excelData = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], {
								raw: false,
								defval: ""
							});
							resolve(excelData);

						}.bind(this));

					}; //function on reader

					reader.onerror = function (ex) {
						reject(ex);
					};
					reader.readAsBinaryString(file);

				}
			});

		},

		checkFieldIsValid: function (oData) {
			let aInvalidField = [];
			let sProcessTable = this.getModel("selectionModel").getProperty("/selectedProcessTable");
			if (sProcessTable === "I2P_Invest to Produce") {
				["Workstream", "Subteam", "Category"].forEach((sField) => {
					if (!oData[sField]) {
						aInvalidField.push(sField);
					}
				})
			} else {
				["Workstream", "Category"].forEach((sField) => {
					if (!oData[sField]) {
						aInvalidField.push(sField);
					}
				})
			}

			return aInvalidField;

		},

		idStatusFormatter: function (sStatus, sDeactivated) {
			if (sDeactivated === "X") {
				return "Error";
			}

			switch (sStatus) {
				case "Saved":
					{
						return "Information";
						break;
					}
				case "Released":
					{
						return "Success";
						break;
					}

			}

		},
		idStatusIconFormatter: function (sStatus, sDeactivated) {
			if (sDeactivated === "X") {
				return "sap-icon://error";
			}

			switch (sStatus) {
				case "Saved":
					{
						return "sap-icon://information";
						break;
					}
				case "Released":
					{
						return "sap-icon://sys-enter-2";
						break;
					}
				default:
					{
						return "";
					}
			}

		},

		idStatusTooltipFormatter: function (sStatus, sDeactivated) {
			if (sDeactivated === "X") {
				return "Deactivated";
			}

			return sStatus;

		},

		customTreeItemPaddingClass: function () {
			console.log('Hello');
			return "Hello";
		},

		createSingleEmptyQuesPayload: function (oData) {
			// Create payload depend on process level
			let oSelectedProcess = this.getModel("selectionModel").getProperty("/selectedProcess");
			let oBasicPayload = {
				Mandt: "011",
				Rolloutprogram: this.getModel("selectionModel").getProperty("/selectedProgram"),
				Bmsprocess: this.getModel("selectionModel").getProperty("/selectedProcessTable"),
				L3id: "",
				SubscenarioId: "",
				Solmanid: "",
				Version: "",
				Quescounter: "",
				Status: "",
				Workstream: "",
				Subteam: "",
				Deactivated: "",
				Category: "",
				L3vOccId : "", // Occ id will be update later when saving because of copy functionality
				L3OccId : "",
				L2OccId : ""
			}
			if (oSelectedProcess.LevelId === "L2") {
				oBasicPayload.SubscenarioId = oSelectedProcess.ProcessId;
			} else if (oSelectedProcess.LevelId === "L3") {
				oBasicPayload.L3id = oSelectedProcess.ProcessId;
			} else if (oSelectedProcess.LevelId === "L3V") {
				oBasicPayload.Solmanid = oSelectedProcess.ProcessId;
			}

			return oBasicPayload;
		},

		getUploadRequiredDataField: function () {
			return ["L2", "L3", "L3V", "Question", "Workstream", "Subteam"]
		},

		_clearCopiedQuestions: function () {
			this.getModel("displayModel").setProperty("/enableCopyBtn", true);
			this.getModel("displayModel").setProperty("/enablePasteBtn", false);
			this.getModel("selectionModel").setProperty("/copiedQuestions", []);
		}
	};
});