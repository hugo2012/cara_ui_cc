sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/ui/model/Sorter",

	"../modules/DetailInputConfiguration",
	"../modules/Base"
], function (Controller, JSONModel, Filter, FilterOperator, Sorter, DetailInputConfiguration, Base) {
	"use strict";

	return Base.extend("com.bosch.rbf0.cara.configcatalogue.controller.imgMaster.ConfigurationDetail", {
		oDetailInputFragController: DetailInputConfiguration,
		onInit: function () {
			Base.prototype.onInit.apply(this);
			this.getView().setModel(new JSONModel, "comboBoxModel");

			sap.ui.getCore().getEventBus().subscribe("MasterImgNodeTreeTable", "ItemChange", function (sChannel, sEvent, oData) {
				var aToUpdateItem = oData.aItem;
				var aListItem = this.getView().getModel("detailModel").getProperty("/DetailItemsSet");

				if (oData.bIsRemove) { // Remove Item
					aToUpdateItem.forEach(function (oRemoveItem) {
						const index = aListItem.findIndex(function (oItem) {
							return oItem.img_path === oRemoveItem.img_path;
						});
						if (index > -1) { // only splice array when item is found
							aListItem.splice(index, 1); // 2nd parameter means remove one item only
						}
					});
				} else { // Add item
					// aListItem = aListItem.concat(aToUpdateItem);
					if (aListItem.length !== 0) {
						for (var i in aToUpdateItem) {
							var item = aToUpdateItem[i];
							var isItemExist = false;
							for (var j in aListItem) {
								if (item.ImgPath === aListItem[j].ImgPath) {
									isItemExist = true;
								}
							}
							if (!isItemExist) {
								aListItem.push(item);
							}
						}
					} else {
						aListItem = aListItem.concat(aToUpdateItem);
						// this.getView().getModel("detailModel").setProperty("/DetailItemsSet", aListItem);
						// this._onInitHightLightRow(aListItem);
					}
				}

				this.getView().getModel("detailModel").setProperty("/DetailItemsSet", aListItem);
				this.getOwnerComponent().getModel("screenModel").setProperty("/isChanged", true); //
			}.bind(this));
		},
		onAfterRendering: function (oEvent) {
			Base.prototype.onAfterRendering.apply(this);
			this.getView().setModel(new sap.ui.model.json.JSONModel(), "detailModel"); // Init model
			this.getView().getModel("detailModel").setProperty("/DetailItemsSet", []); //Refer item specific data

			this.fillCategoryCb();
			this.fillSapsystemCb();
			this.fillConfigureCb();
			this.fillTeamCb();
			this.fillProcessTableCb();
			this.fillActionCb();
			this.fillConfigFreq();
		},

		onTableItemPressed: function (evt) {
			var selectedPath = this.getView().byId("detailTable").getContextByIndex(evt.getParameter("rowIndex")).sPath;
			this.selectedPath = selectedPath; // Current click row
			this.oSelectedRowIndex = evt.getParameter("rowIndex");
			var oContext = this.getView().byId("detailTable").getModel("detailModel").getProperty(selectedPath);
			if (!this.oDetailInputFrag) {
				sap.ui.core.Fragment.load({
					id: this.getView().getId(),
					name: "com.bosch.rbf0.cara.configcatalogue.view.fragment.DetailInputConfiguration",
					controller: this
				}).then(function (oDialog) {
					this.oDetailInputFrag = oDialog;
					this.getView().addDependent(oDialog);
					this.oDetailInputFrag.open();

					var oEditInitData = {
						...oContext,
						rootContextPath: selectedPath // For fragment to traceback item data
					};
					this.oDetailInputFragController.init(this.getView(), oEditInitData);

				}.bind(this));
			} else {
				this.oDetailInputFrag.open();

				var oEditInitData = {
					...oContext,
					rootContextPath: selectedPath // For fragment to traceback item data
				};
				this.oDetailInputFragController.init(this.getView(), oEditInitData);
			}
		},
		onCancel: function () {
			var isFormFieldEdited = this.oView.getModel("editDetailsModel").getData() && this.oView.getModel("editDetailsModel").getData()
				.isFormEdited || false;
			if (isFormFieldEdited) {
				sap.m.MessageBox.warning("Do you want to save the entered data.", {
					actions: [sap.m.MessageBox.Action.YES, sap.m.MessageBox.Action.CANCEL],
					emphasizedAction: sap.m.MessageBox.Action.YES,
					onClose: function (sAction) {
						if (sAction === sap.m.MessageBox.Action.YES) {
							this.onInputSave();
							this.oDetailInputFrag.close();
						} else {
							this.oDetailInputFrag.close();
						}
					}.bind(this)
				});
			} else {
				this.oDetailInputFrag.close();
			}
		},
		onInputSave: function () {
			var bIsValid = this.oDetailInputFragController.validateFormField();
			if (!bIsValid) {
				sap.m.MessageBox.error("Please fill all mandatory fields");
				return;
			}

			var oUpdatedData = this.getView().getModel("editDetailsModel").getData();
			var oContext = this.getView().byId("detailTable").getModel("detailModel").getProperty(this.selectedPath);
			oContext.Category = oUpdatedData.Category;
			oContext.Sapsystem = oUpdatedData.Sapsystem;
			oContext.Proresp = oUpdatedData.Proresp;
			oContext.Subprocess = oUpdatedData.Subprocess;
			oContext.Action = oUpdatedData.Action;
			oContext.Rules = oUpdatedData.Rules;
			oContext.Config = oUpdatedData.Config;
			oContext.Teamresp = oUpdatedData.Teamresp;
			oContext.ConfigFreq = oUpdatedData.ConfigFreq;
			this.getView().byId("detailTable").getModel("detailModel").setProperty(this.selectedPath, oContext);
			// this.getView().byId("detailTable").getModel("detailModel").refresh();
			// Fire change event to update combobox
			let oSelectedRow = this.byId("detailTable").getRows()[this.oSelectedRowIndex];
			let oProrespCb = oSelectedRow.getCells()[5];
			let oActionCb = oSelectedRow.getCells()[7];

			oActionCb.fireSelectionChange({
				selectedItem: oActionCb.getItemByKey(oContext.Action)
			});
			oProrespCb.fireSelectionChange({
				selectedItem: oProrespCb.getItemByKey(oContext.Proresp)
			});
			this.oDetailInputFrag.close();

		},
		onSaveAll: function () {
			var isFormValidated = this.validateFormField();
			var that = this;
			if (!isFormValidated) {
				sap.m.MessageBox.error("Please fill all mandatory fields");
			} else {
				var aItem = this.getView().byId("detailTable").getModel("detailModel").getProperty("/DetailItemsSet");
				var aPromise = [];
				if (!aItem.length) {
					sap.m.MessageBox.warning("There is no data to save");
					return;
				}
				that.setBusy(true);
				aItem.forEach(function (oData, index) {
					var requestPayload = {
						"ImgPath": oData.selectedNode.join(' -> ') || '',
						"Mod": oData.Mod || oData.ImgPath.split("->")[0].trim() || '',
						"Submodule": oData.Submodule || oData.selectedNode[1] || '',
						"Submodule2": oData.Submodule2 || oData.selectedNode[2] || '',
						"Submodule3": oData.Submodule3 || oData.selectedNode[3] || '',
						"Submodule4": oData.Submodule4 || oData.selectedNode[4] || '',
						"Submodule5": oData.Submodule5 || oData.selectedNode[5] || '',
						"Category": oData.Category || '',
						"Sapsystem": oData.Sapsystem || '',
						"Proresp": oData.Proresp || '',
						"Subprocess": oData.Subprocess || '',
						"Action": oData.Action || '',
						"Config": oData.Config || '',
						"Rules": oData.Rules || '',
						"Teamresp": oData.Teamresp || '',
						"ConfigFreq": oData.ConfigFreq || ''
					};

					aPromise.push(that.getService(requestPayload).createConfig(requestPayload).then(
						function (oResponse) {
							return {
								index: index,
								response: oResponse
							};
						},
						function (oError) {
							return {
								index: index,
								error: oError
							};
						}
					));
				});
				Promise.allSettled(aPromise).then((aResult) => {
					let aErrorMessage = [];
					let aSuccessMessage = [];
					aResult.forEach((oResult) => {
						if (oResult.value.error) {
							aErrorMessage.push(
								`Record ${oResult.value.index + 1}: ${that.getService().getErrorMessage(oResult.value.error) || 'Unknown error'}`);
						} else {
							aSuccessMessage.push(`Record ${oResult.value.index + 1}: Create successful`);
						}
					});
					that.setBusy(false);
					if (aErrorMessage.length) {
						that.showMultileLineErrorMessageBox("Save records fail", aErrorMessage);
					}
					if (aSuccessMessage.length) {
						that.showMultileLineSuccessMessageBox("Save records success", aSuccessMessage);
					}
					that.getOwnerComponent().getModel("screenModel").setProperty("/isChanged", false); // Check to navigate
				}).finally(()=>{
					that.refreshTable();
				})
			}
		},
		onInputEnter: function () { // For fragment screeen
			this.oView.getModel("editDetailsModel").setProperty("/isFormEdited", true);
		},
		onInputChange: function () { // For main screen
			this.getOwnerComponent().getModel("screenModel").setProperty("/isChanged", true); // Check to navigate
		},
		onProrespCbSelectionChange: function (oEvent) {
			var oSelectedItem = oEvent.getParameter("selectedItem");
			var aSubProcess = oSelectedItem.getBindingContext("comboBoxModel").getObject().Subprocess;
			this.getView().getModel("comboBoxModel").setProperty("/subProcessList", aSubProcess);
			var sPath = oSelectedItem.getBindingContext("detailModel").getPath();
			this.getView().getModel("detailModel").setProperty(sPath + "/subprocess", "");
		},
		onActionColumnChange: function (oEvent) {
			// Only binding property so access property binding
			let oSelectedItem = oEvent.getParameters().selectedItem;
			let sKey = oSelectedItem.getKey();
			let sBindingPath = oEvent.getSource().getBindingInfo("selectedKey").binding.getContext().getPath();
			let oBindingModel = oEvent.getSource().getBindingInfo("selectedKey").binding.getContext().getModel();
			this.getView().getController().onInputChange();
			this.getView().getController().fillTeamConfigSet(sKey, oBindingModel, sBindingPath);
		},
		onRowDeleteBtnPress: function (oEvent) {
			var sContextPath = oEvent.getSource().getBindingContext("detailModel").getPath();
			var oContextData = this.getView().getModel("detailModel").getProperty(sContextPath);
			var index = sContextPath.split("/").slice(-1)[0];
			var detailData = this.getView().getModel("detailModel").getProperty("/DetailItemsSet");
			detailData.splice(index, 1);
			this.getView().getModel("detailModel").refresh();
			sap.ui.getCore().getEventBus().publish("CreateConfigurationDetail", "UnselectItem", [{
				ImgPath: oContextData.ImgPath
			}]);
		},
		
		refreshTable(){
			let aData = this.getModel("detailModel").getProperty("/DetailItemsSet");
			let aEventPayload = aData.map((oData) => { return {ImgPath: oData.ImgPath}});
			this.getModel("detailModel").setProperty("/DetailItemsSet", []);
			
			sap.ui.getCore().getEventBus().publish("CreateConfigurationDetail", "UnselectItem", aEventPayload);
		},

		fillCategoryCb: function () {
			this.getService().getAllCategory().then(
				function (aData) {
					this.getView().getModel("comboBoxModel").setProperty("/categoryList", aData);
				}.bind(this),
				function (oError) {}.bind(this)
			);
		},
		fillSapsystemCb: function () {
			this.getService().getAllSystem().then(
				function (aData) {
					this.getView().getModel("comboBoxModel").setProperty("/sapsystemList", aData);
				}.bind(this),
				function (oError) {}.bind(this)
			);
		},
		fillConfigureCb: function () {
			this.getService().getAllConfigure().then(
				function (aData) {
					this.getView().getModel("comboBoxModel").setProperty("/configureList", aData);
				}.bind(this),
				function (oError) {}.bind(this)
			);
		},
		fillTeamCb: function () {
			this.getService().getAllTeam().then(
				function (aData) {
					this.getView().getModel("comboBoxModel").setProperty("/teamList", aData);
				}.bind(this),
				function (oError) {}.bind(this)
			);
		},
		fillProcessTableCb: function () {
			this.getService().getAllProcessTable().then(
				function (aData) {
					let oProcessMap = {};
					for (let oProcessData of aData) {
						if (!oProcessMap[oProcessData.Proresp]) {
							oProcessMap[oProcessData.Proresp] = {
								Proresp: oProcessData.Proresp,
								Description: oProcessData.Description,
								Subprocess: []
							}
						}
						if (oProcessData.Subprocess) {
							oProcessMap[oProcessData.Proresp].Subprocess.push(oProcessData.Subprocess);
						}
					}
					let aDisplayData = [];
					for (let key of Object.keys(oProcessMap)) {
						aDisplayData.push(oProcessMap[key]);
					}
					this.getView().getModel("comboBoxModel").setProperty("/prorespList", aDisplayData);
				}.bind(this),
				function (oError) {}.bind(this)
			);
		},
		fillActionCb: function () {
			this.getService().getAllAction().then(
				function (aData) {
					this.getView().getModel("comboBoxModel").setProperty("/actionSetList", aData);
				}.bind(this),
				function (oError) {}.bind(this)
			);
		},
		fillTeamConfigSet: function (sAction, oModel, sPath) { // Action for filer, sPath for setProperty
			let that = this;
			this.getService().getTeamConfig(sAction).then(
				function (aData) {
					let aConfigModeSet = aData.map(oItem => oItem.Config);
					let aTeamrespSet = aData.map(oItem => oItem.Teamresp);
					let sConfigPath = `${sPath}/configModeList`;
					let sTeamPath = `${sPath}/teamrespList`;

					oModel.setProperty(sConfigPath, [...new Set(aConfigModeSet)]);
					oModel.setProperty(sTeamPath, [...new Set(aTeamrespSet)]);
				},
				function (oError) {}
			)
		},
		fillConfigFreq: function () {
			this.getService().getAllConfigFreq().then(
				function (aData) {
					this.getView().getModel("comboBoxModel").setProperty("/configFreqList", aData);
				}.bind(this)
			);
		},
		validateFormField: function () {
			var aItem = this.getView().byId("detailTable").getModel("detailModel").getProperty("/DetailItemsSet");
			for (var index = 0; index < aItem.length; index++) {
				var oData = aItem[index];
				if (!oData.selectedNode || oData.selectedNode.length === 0) {
					return false;
				} else if (!oData.Category) {
					return false;
				} else if (!oData.Sapsystem) {
					return false;
				} else if (!oData.Proresp) {
					return false;
				} else if (!oData.Action) {
					return false;
				}
			}

			return true;
		},
	});

});